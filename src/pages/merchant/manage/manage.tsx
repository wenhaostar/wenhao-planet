import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Package, DollarSign, Users, LogOut, Plus, ToggleLeft, ToggleRight, Trash2, Eye, ChartBarBig, Pencil, QrCode, Upload, X, Search, CircleAlert, Settings } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogFooter } from '@/components/ui/dialog'
import { Network } from '@/network'

interface MerchantInfo {
  id: string
  username: string
  name: string
  account_type: 'master' | 'sub'
  parent_id?: string
  payment_qr_code_url?: string
}

interface Product {
  id: string
  name: string
  price: string
  stock: number
  is_active: boolean
  images: string[]
  category?: string
  description?: string
  weight?: number
}

interface SubAccount {
  id: string
  username: string
  name: string
  created_at: string
}

interface DailyRevenue {
  total_revenue: string
  order_count: number
}

interface ProductFormData {
  name: string
  price: string
  stock: string
  category: string
  description: string
  images: string[]
}

export default function MerchantManage() {
  const [merchantInfo, setMerchantInfo] = useState<MerchantInfo | null>(null)
  const [activeTab, setActiveTab] = useState<'products' | 'revenue' | 'accounts' | 'payment' | 'settings'>('products')
  const [products, setProducts] = useState<Product[]>([])
  const [dailyRevenue, setDailyRevenue] = useState<DailyRevenue | null>(null)
  const [subAccounts, setSubAccounts] = useState<SubAccount[]>([])
  const [paymentQrUrl, setPaymentQrUrl] = useState<string>('')
  const [uploadingQr, setUploadingQr] = useState(false)
  const [loading, setLoading] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  // 店铺设置
  const [shopSettings, setShopSettings] = useState({
    name: '',
    description: '',
    phone: ''
  })

  // 商品搜索和筛选
  const [searchKeyword, setSearchKeyword] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [allCategories, setAllCategories] = useState<string[]>([])

  // 批量选择
  const [batchMode, setBatchMode] = useState(false)
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set())

  // 创建子账号弹窗
  const [createAccountDialog, setCreateAccountDialog] = useState(false)
  const [newAccount, setNewAccount] = useState({ username: '', password: '', name: '' })

  // 新增商品弹窗
  const [addProductDialog, setAddProductDialog] = useState(false)
  const [productForm, setProductForm] = useState<ProductFormData>({
    name: '',
    price: '',
    stock: '',
    category: '',
    description: '',
    images: []
  })
  const [uploadingImage, setUploadingImage] = useState(false)

  // 编辑商品弹窗
  const [editProductDialog, setEditProductDialog] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [editForm, setEditForm] = useState<ProductFormData>({
    name: '',
    price: '',
    stock: '',
    category: '',
    description: '',
    images: []
  })
  const [uploadingEditImage, setUploadingEditImage] = useState(false)

  useEffect(() => {
    const merchant = Taro.getStorageSync('merchantInfo')
    if (!merchant) {
      Taro.redirectTo({ url: '/pages/merchant/login/login' })
      return
    }
    setMerchantInfo(merchant)
    // 初始化店铺设置
    setShopSettings({
      name: merchant.name || '',
      description: merchant.description || '',
      phone: merchant.phone || ''
    })
  }, [])

  useEffect(() => {
    if (merchantInfo) {
      loadProducts()
      loadDailyRevenue()
      loadPaymentQrCode()
      if (merchantInfo.account_type === 'master') {
        loadSubAccounts()
      }
    }
  }, [merchantInfo, refreshKey])

  // 保存店铺设置
  const saveShopSettings = async () => {
    if (!merchantInfo) return
    if (!shopSettings.name) {
      Taro.showToast({ title: '请输入店铺名称', icon: 'none' })
      return
    }
    try {
      setLoading(true)
      const res = await Network.request({
        url: '/api/merchant/settings',
        method: 'PUT',
        data: {
          merchantId: merchantInfo.id,
          name: shopSettings.name,
          description: shopSettings.description,
          phone: shopSettings.phone
        }
      })
      if (res.data?.code === 200) {
        // 更新本地存储
        const updatedMerchant = { ...merchantInfo, ...shopSettings }
        Taro.setStorageSync('merchantInfo', updatedMerchant)
        setMerchantInfo(updatedMerchant)
        Taro.showToast({ title: '保存成功', icon: 'success' })
      } else {
        Taro.showToast({ title: res.data?.msg || '保存失败', icon: 'none' })
      }
    } catch (error) {
      console.error('保存店铺设置失败:', error)
      Taro.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const loadProducts = async () => {
    if (!merchantInfo) return
    try {
      const res = await Network.request({
        url: '/api/merchant/products',
        method: 'GET',
        data: { merchantId: merchantInfo.id }
      })
      if (res.data?.code === 200) {
        const productList = res.data.data || []
        setProducts(productList)
        // 提取所有分类
        const categories = Array.from(new Set(productList.map((p: Product) => p.category || '默认'))) as string[]
        setAllCategories(categories)
      }
    } catch (error) {
      console.error('加载商品失败:', error)
    }
  }

  // 筛选后的商品列表
  const getFilteredProducts = () => {
    return products.filter(product => {
      // 搜索关键字过滤
      if (searchKeyword && !product.name.toLowerCase().includes(searchKeyword.toLowerCase())) {
        return false
      }
      // 分类过滤
      if (categoryFilter !== 'all' && product.category !== categoryFilter) {
        return false
      }
      return true
    })
  }

  // 库存预警数量
  const getLowStockCount = () => {
    return products.filter(p => p.stock <= 5 && p.is_active).length
  }

  const loadDailyRevenue = async () => {
    if (!merchantInfo) return
    try {
      const res = await Network.request({
        url: '/api/merchant/revenue/daily',
        method: 'GET',
        data: { merchantId: merchantInfo.id }
      })
      if (res.data?.code === 200) {
        setDailyRevenue(res.data.data)
      }
    } catch (error) {
      console.error('加载收款统计失败:', error)
    }
  }

  const loadSubAccounts = async () => {
    if (!merchantInfo) return
    try {
      const res = await Network.request({
        url: '/api/merchant/sub-accounts',
        method: 'GET',
        data: { merchantId: merchantInfo.id }
      })
      if (res.data?.code === 200) {
        setSubAccounts(res.data.data || [])
      }
    } catch (error) {
      console.error('加载子账号失败:', error)
    }
  }

  // 上传商品图片
  const uploadProductImage = async (type: 'add' | 'edit') => {
    try {
      const result = await Taro.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera']
      })
      const tempFilePath = result.tempFilePaths[0]
      console.log('选择的商品图片:', tempFilePath)

      if (type === 'add') {
        setUploadingImage(true)
      } else {
        setUploadingEditImage(true)
      }

      const uploadRes = await Network.uploadFile({
        url: '/api/upload/image',
        filePath: tempFilePath,
        name: 'file'
      })

      console.log('上传商品图片响应:', uploadRes)

      const data = typeof uploadRes.data === 'string' ? JSON.parse(uploadRes.data) : uploadRes.data
      if (data.code === 200 && data.data?.url) {
        if (type === 'add') {
          const newImages = [...productForm.images, data.data.url]
          setProductForm({ ...productForm, images: newImages })
        } else {
          const newImages = [...editForm.images, data.data.url]
          setEditForm({ ...editForm, images: newImages })
        }
        Taro.showToast({ title: '图片上传成功', icon: 'success' })
      } else {
        throw new Error(data.msg || '上传失败')
      }
    } catch (error: any) {
      console.error('上传商品图片失败:', error)
      Taro.showToast({ title: error.message || '上传失败', icon: 'none' })
    } finally {
      setUploadingImage(false)
      setUploadingEditImage(false)
    }
  }

  // 删除商品图片
  const removeProductImage = (index: number, type: 'add' | 'edit') => {
    if (type === 'add') {
      const newImages = productForm.images.filter((_, i) => i !== index)
      setProductForm({ ...productForm, images: newImages })
    } else {
      const newImages = editForm.images.filter((_, i) => i !== index)
      setEditForm({ ...editForm, images: newImages })
    }
  }

  // 加载收款码
  const loadPaymentQrCode = async () => {
    if (!merchantInfo) return
    try {
      const res = await Network.request({
        url: '/api/merchant/payment-qrcode',
        method: 'GET',
        data: { merchantId: merchantInfo.id }
      })
      console.log('收款码响应:', res.data)
      if (res.data?.code === 200 && res.data?.data?.payment_qr_code_url) {
        setPaymentQrUrl(res.data.data.payment_qr_code_url)
      }
    } catch (error) {
      console.error('加载收款码失败:', error)
    }
  }

  // 上传收款码
  const uploadPaymentQrCode = async () => {
    if (!merchantInfo) return
    try {
      const result = await Taro.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera']
      })
      const tempFilePath = result.tempFilePaths[0]
      console.log('选择的收款码图片:', tempFilePath)

      setUploadingQr(true)

      const uploadRes = await Network.uploadFile({
        url: '/api/upload/image',
        filePath: tempFilePath,
        name: 'file'
      })

      console.log('上传收款码响应:', uploadRes)

      const data = typeof uploadRes.data === 'string' ? JSON.parse(uploadRes.data) : uploadRes.data
      if (data.code === 200 && data.data?.url) {
        const qrCodeUrl = data.data.url

        // 保存到商家信息
        const saveRes = await Network.request({
          url: '/api/merchant/payment-qrcode',
          method: 'PUT',
          data: {
            merchantId: merchantInfo.id,
            qrCodeUrl: qrCodeUrl
          }
        })

        console.log('保存收款码响应:', saveRes)

        if (saveRes.data?.code === 200) {
          setPaymentQrUrl(qrCodeUrl)
          Taro.showToast({ title: '收款码上传成功', icon: 'success' })
        } else {
          throw new Error(saveRes.data?.msg || '保存失败')
        }
      } else {
        throw new Error(data.msg || '上传失败')
      }
    } catch (error: any) {
      console.error('上传收款码失败:', error)
      Taro.showToast({ title: error.message || '上传失败', icon: 'none' })
    } finally {
      setUploadingQr(false)
    }
  }

  const toggleProductStatus = async (product: Product) => {
    if (!merchantInfo) return
    try {
      setLoading(true)
      const res = await Network.request({
        url: `/api/merchant/products/${product.id}/status`,
        method: 'PUT',
        data: {
          merchantId: merchantInfo.id,
          isActive: !product.is_active
        }
      })
      if (res.data?.code === 200) {
        Taro.showToast({
          title: product.is_active ? '已下架' : '已上架',
          icon: 'success'
        })
        setRefreshKey(prev => prev + 1)
      }
    } catch (error) {
      console.error('更新商品状态失败:', error)
      Taro.showToast({ title: '操作失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  // 批量上下架
  const batchToggleStatus = async (action: 'activate' | 'deactivate') => {
    if (!merchantInfo || selectedProducts.size === 0) return
    try {
      setLoading(true)
      for (const productId of selectedProducts) {
        const product = products.find(p => p.id === productId)
        if (product) {
          await Network.request({
            url: `/api/merchant/products/${productId}/status`,
            method: 'PUT',
            data: {
              merchantId: merchantInfo.id,
              isActive: action === 'activate'
            }
          })
        }
      }
      Taro.showToast({
        title: action === 'activate' ? '批量上架成功' : '批量下架成功',
        icon: 'success'
      })
      setSelectedProducts(new Set())
      setBatchMode(false)
      setRefreshKey(prev => prev + 1)
    } catch (error) {
      console.error('批量操作失败:', error)
      Taro.showToast({ title: '操作失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  // 切换选择
  const toggleSelect = (productId: string) => {
    const newSelected = new Set(selectedProducts)
    if (newSelected.has(productId)) {
      newSelected.delete(productId)
    } else {
      newSelected.add(productId)
    }
    setSelectedProducts(newSelected)
  }

  // 全选/取消全选
  const toggleSelectAll = () => {
    if (selectedProducts.size === getFilteredProducts().length) {
      setSelectedProducts(new Set())
    } else {
      setSelectedProducts(new Set(getFilteredProducts().map(p => p.id)))
    }
  }

  // 新增商品
  const handleAddProduct = async () => {
    if (!merchantInfo) return
    if (!productForm.name || !productForm.price || !productForm.stock) {
      Taro.showToast({ title: '请填写必填项', icon: 'none' })
      return
    }
    try {
      setLoading(true)
      const res = await Network.request({
        url: '/api/merchant/products',
        method: 'POST',
        data: {
          merchantId: merchantInfo.id,
          name: productForm.name,
          price: parseFloat(productForm.price),
          stock: parseInt(productForm.stock),
          category: productForm.category || '默认',
          description: productForm.description,
          images: productForm.images
        }
      })
      if (res.data?.code === 200) {
        Taro.showToast({ title: '添加成功', icon: 'success' })
        setAddProductDialog(false)
        setProductForm({ name: '', price: '', stock: '', category: '', description: '', images: [] })
        setRefreshKey(prev => prev + 1)
      } else {
        Taro.showToast({ title: res.data?.msg || '添加失败', icon: 'none' })
      }
    } catch (error) {
      console.error('添加商品失败:', error)
      Taro.showToast({ title: '添加失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  // 编辑商品
  const handleEditProduct = async () => {
    if (!merchantInfo || !editingProduct) return
    if (!editForm.name || !editForm.price || !editForm.stock) {
      Taro.showToast({ title: '请填写必填项', icon: 'none' })
      return
    }
    try {
      setLoading(true)
      const res = await Network.request({
        url: `/api/merchant/products/${editingProduct.id}`,
        method: 'PUT',
        data: {
          merchantId: merchantInfo.id,
          name: editForm.name,
          price: parseFloat(editForm.price),
          stock: parseInt(editForm.stock),
          category: editForm.category || '默认',
          description: editForm.description,
          images: editForm.images
        }
      })
      if (res.data?.code === 200) {
        Taro.showToast({ title: '修改成功', icon: 'success' })
        setEditProductDialog(false)
        setEditingProduct(null)
        setRefreshKey(prev => prev + 1)
      } else {
        Taro.showToast({ title: res.data?.msg || '修改失败', icon: 'none' })
      }
    } catch (error) {
      console.error('修改商品失败:', error)
      Taro.showToast({ title: '修改失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  // 删除商品
  const handleDeleteProduct = (product: Product) => {
    if (!merchantInfo) return
    Taro.showModal({
      title: '确认删除',
      content: `确定要删除商品"${product.name}"吗？`,
      success: async (res) => {
        if (res.confirm) {
          try {
            setLoading(true)
            const response = await Network.request({
              url: `/api/merchant/products/${product.id}`,
              method: 'DELETE',
              data: { merchantId: merchantInfo.id }
            })
            if (response.data?.code === 200) {
              Taro.showToast({ title: '删除成功', icon: 'success' })
              setRefreshKey(prev => prev + 1)
            } else {
              Taro.showToast({ title: response.data?.msg || '删除失败', icon: 'none' })
            }
          } catch (error) {
            console.error('删除商品失败:', error)
            Taro.showToast({ title: '删除失败', icon: 'none' })
          } finally {
            setLoading(false)
          }
        }
      }
    })
  }

  const openEditDialog = (product: Product) => {
    setEditingProduct(product)
    setEditForm({
      name: product.name,
      price: product.price.toString(),
      stock: product.stock.toString(),
      category: product.category || '',
      description: product.description || '',
      images: product.images || []
    })
    setEditProductDialog(true)
  }

  const createSubAccount = async () => {
    if (!merchantInfo) return
    if (!newAccount.username || !newAccount.password || !newAccount.name) {
      Taro.showToast({ title: '请填写完整信息', icon: 'none' })
      return
    }
    try {
      setLoading(true)
      const res = await Network.request({
        url: '/api/merchant/sub-account',
        method: 'POST',
        data: {
          merchantId: merchantInfo.id,
          ...newAccount
        }
      })
      if (res.data?.code === 200) {
        Taro.showToast({ title: '创建成功', icon: 'success' })
        setCreateAccountDialog(false)
        setNewAccount({ username: '', password: '', name: '' })
        loadSubAccounts()
      } else {
        Taro.showToast({ title: res.data?.msg || '创建失败', icon: 'none' })
      }
    } catch (error) {
      console.error('创建子账号失败:', error)
      Taro.showToast({ title: '创建失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const deleteSubAccount = async (accountId: string) => {
    if (!merchantInfo) return
    Taro.showModal({
      title: '确认删除',
      content: '确定要删除这个子账号吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const response = await Network.request({
              url: `/api/merchant/sub-account/${accountId}`,
              method: 'DELETE',
              data: { merchantId: merchantInfo.id }
            })
            if (response.data?.code === 200) {
              Taro.showToast({ title: '删除成功', icon: 'success' })
              loadSubAccounts()
            } else {
              Taro.showToast({ title: response.data?.msg || '删除失败', icon: 'none' })
            }
          } catch (error) {
            console.error('删除子账号失败:', error)
            Taro.showToast({ title: '删除失败', icon: 'none' })
          }
        }
      }
    })
  }

  const handleLogout = () => {
    Taro.showModal({
      title: '退出登录',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          Taro.removeStorageSync('merchantInfo')
          Taro.removeStorageSync('merchantToken')
          Taro.redirectTo({ url: '/pages/merchant/login/login' })
        }
      }
    })
  }

  const goToOrders = () => {
    Taro.navigateTo({ url: '/pages/merchant/orders/orders' })
  }

  const goToDashboard = () => {
    Taro.navigateTo({ url: '/pages/merchant/dashboard/dashboard' })
  }

  if (!merchantInfo) return null

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 顶部信息卡片 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View className="flex items-center justify-between">
            <View>
              <Text className="text-lg font-bold">{merchantInfo.name}</Text>
              <Text className="block text-sm text-gray-500 mt-1">
                {merchantInfo.account_type === 'master' ? '母账号' : '子账号'}
              </Text>
            </View>
            <View className="flex items-center gap-2">
              <Button size="sm" variant="outline" onClick={goToDashboard}>
                <ChartBarBig size={16} color="#dc2626" className="mr-1" />
                看板
              </Button>
              <Button size="sm" variant="outline" onClick={goToOrders}>
                <Eye size={16} color="#dc2626" className="mr-1" />
                订单
              </Button>
              <Button size="sm" variant="outline" onClick={handleLogout}>
                <LogOut size={16} color="#dc2626" />
              </Button>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 今日收款卡片 - 可点击进入看板 */}
      <Card className="mx-4 mt-4" onClick={goToDashboard}>
        <CardContent className="p-4">
          <View className="flex items-center justify-between">
            <View className="flex items-center gap-2">
              <DollarSign size={24} color="#dc2626" />
              <Text className="font-semibold">今日收款</Text>
            </View>
            <View className="text-right">
              <Text className="text-2xl font-bold text-red-600">
                ¥{dailyRevenue?.total_revenue || '0.00'}
              </Text>
              <Text className="block text-xs text-gray-500 mt-1">
                {dailyRevenue?.order_count || 0} 笔订单
              </Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 标签切换 */}
      <View className="flex mx-4 mt-4 bg-white rounded-lg p-1">
        <View
          className={`flex-1 py-2 text-center rounded ${activeTab === 'products' ? 'bg-red-600 text-white' : 'text-gray-600'}`}
          onClick={() => setActiveTab('products')}
        >
          <Text>商品管理</Text>
        </View>
        <View
          className={`flex-1 py-2 text-center rounded ${activeTab === 'revenue' ? 'bg-red-600 text-white' : 'text-gray-600'}`}
          onClick={() => setActiveTab('revenue')}
        >
          <Text>收款统计</Text>
        </View>
        <View
          className={`flex-1 py-2 text-center rounded ${activeTab === 'payment' ? 'bg-red-600 text-white' : 'text-gray-600'}`}
          onClick={() => setActiveTab('payment')}
        >
          <Text>收款码</Text>
        </View>
        <View
          className={`flex-1 py-2 text-center rounded ${activeTab === 'settings' ? 'bg-red-600 text-white' : 'text-gray-600'}`}
          onClick={() => setActiveTab('settings')}
        >
          <Text>设置</Text>
        </View>
        {merchantInfo.account_type === 'master' && (
          <View
            className={`flex-1 py-2 text-center rounded ${activeTab === 'accounts' ? 'bg-red-600 text-white' : 'text-gray-600'}`}
            onClick={() => setActiveTab('accounts')}
          >
            <Text>账号</Text>
          </View>
        )}
      </View>

      {/* 商品管理 */}
      {activeTab === 'products' && (
        <View className="px-4 mt-4 mb-20">
          {/* 库存预警提示 */}
          {getLowStockCount() > 0 && !batchMode && (
            <Card className="mb-4 border-orange-400 bg-orange-50">
              <CardContent className="p-3">
                <View className="flex items-center gap-2">
                  <CircleAlert size={20} color="#f59e0b" />
                  <Text className="text-orange-700 font-medium">
                    库存预警：有 {getLowStockCount()} 个商品库存不足（≤5件）
                  </Text>
                </View>
              </CardContent>
            </Card>
          )}

          {/* 批量操作栏 */}
          {batchMode ? (
            <View className="bg-white rounded-lg p-3 mb-4 shadow-sm">
              <View className="flex items-center justify-between mb-3">
                <View className="flex items-center gap-2">
                  <View
                    className={`w-5 h-5 rounded border ${selectedProducts.size === getFilteredProducts().length ? 'bg-red-600 border-red-600' : 'border-gray-300'}`}
                    onClick={toggleSelectAll}
                  >
                    {selectedProducts.size === getFilteredProducts().length && (
                      <Text className="text-white text-xs text-center">✓</Text>
                    )}
                  </View>
                  <Text className="text-sm">已选择 {selectedProducts.size} 个商品</Text>
                </View>
                <View className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setBatchMode(false)
                      setSelectedProducts(new Set())
                    }}
                  >
                    取消
                  </Button>
                </View>
              </View>
              {selectedProducts.size > 0 && (
                <View className="flex gap-2">
                  <Button
                    size="sm"
                    className="flex-1 bg-green-600"
                    onClick={() => batchToggleStatus('activate')}
                  >
                    批量上架
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => batchToggleStatus('deactivate')}
                  >
                    批量下架
                  </Button>
                </View>
              )}
            </View>
          ) : (
            <View className="flex gap-2 mb-4">
              <View className="flex-1 bg-gray-100 rounded-lg px-3 py-2 flex items-center">
                <Search size={16} color="#9ca3af" />
                <Input
                  className="flex-1 ml-2 bg-transparent"
                  placeholder="搜索商品名称"
                  value={searchKeyword}
                  onInput={(e) => setSearchKeyword(e.detail.value)}
                />
              </View>
              <View
                className={`px-3 py-2 rounded-lg ${categoryFilter !== 'all' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                onClick={() => {
                  // 切换分类筛选
                  if (allCategories.length > 0) {
                    const currentIndex = allCategories.indexOf(categoryFilter)
                    if (currentIndex === allCategories.length - 1) {
                      setCategoryFilter('all')
                    } else {
                      setCategoryFilter(allCategories[currentIndex + 1] || allCategories[0])
                    }
                  }
                }}
              >
                <Text className={`text-sm ${categoryFilter !== 'all' ? 'text-white' : ''}`}>
                  {categoryFilter === 'all' ? '分类' : categoryFilter}
                </Text>
              </View>
              <View
                className="px-3 py-2 rounded-lg bg-gray-100 text-gray-600"
                onClick={() => setBatchMode(true)}
              >
                <Text className="text-sm">多选</Text>
              </View>
            </View>
          )}

          {/* 商品统计 */}
          <View className="flex justify-between text-sm text-gray-500 mb-3">
            <Text>共 {getFilteredProducts().length} 个商品</Text>
            <Text>上架 {products.filter(p => p.is_active).length} / 下架 {products.filter(p => !p.is_active).length}</Text>
          </View>

          {/* 新增商品按钮 */}
          {!batchMode && (
            <Button className="w-full mb-4" onClick={() => setAddProductDialog(true)}>
              <Plus size={16} color="#fff" className="mr-1" />
              新增商品
            </Button>
          )}
	
          {getFilteredProducts().map((product) => (
            <Card key={product.id} className={`mb-3 ${product.stock <= 5 && product.is_active ? 'border-orange-300' : ''}`}>
              <CardContent className="p-4">
                <View className="flex items-center gap-3">
                  {batchMode ? (
                    <View
                      className={`w-5 h-5 rounded border flex-shrink-0 ${selectedProducts.has(product.id) ? 'bg-red-600 border-red-600' : 'border-gray-300'}`}
                      onClick={() => toggleSelect(product.id)}
                    >
                      {selectedProducts.has(product.id) && (
                        <Text className="text-white text-xs text-center">✓</Text>
                      )}
                    </View>
                  ) : null}
                  {product.images?.[0] ? (
                    <Image
                      src={product.images[0]}
                      className={`rounded-lg ${batchMode ? 'w-14 h-14' : 'w-16 h-16'}`}
                      mode="aspectFill"
                    />
                  ) : (
                    <View className={`rounded-lg bg-gray-200 flex items-center justify-center ${batchMode ? 'w-14 h-14' : 'w-16 h-16'}`}>
                      <Package size={24} color="#9ca3af" />
                    </View>
                  )}
                  <View className="flex-1">
                    <Text className="font-semibold">{product.name}</Text>
                    <View className="flex items-center gap-2 mt-1">
                      <Text className={`text-sm ${product.stock <= 5 && product.is_active ? 'text-orange-600 font-medium' : 'text-gray-500'}`}>
                        库存: {product.stock}
                      </Text>
                      {product.stock <= 5 && product.is_active && (
                        <View className="px-1 py-1 bg-orange-100 rounded">
                          <Text className="text-xs text-orange-600">库存不足</Text>
                        </View>
                      )}
                    </View>
                    <Text className="block text-red-600 font-bold mt-1">
                      ¥{product.price}
                    </Text>
                    {product.category && (
                      <Text className="block text-xs text-gray-400 mt-1">
                        {product.category}
                      </Text>
                    )}
                  </View>
                </View>

                {/* 操作按钮 */}
                {!batchMode && (
                  <View className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                    {/* 上下架开关 */}
                    <View
                      className="flex flex-col items-center"
                      onClick={() => toggleProductStatus(product)}
                    >
                      {product.is_active ? (
                        <ToggleRight size={32} color="#22c55e" />
                      ) : (
                        <ToggleLeft size={32} color="#9ca3af" />
                      )}
                      <Text className={`text-xs mt-1 ${product.is_active ? 'text-green-600' : 'text-gray-500'}`}>
                        {product.is_active ? '已上架' : '已下架'}
                      </Text>
                    </View>

                  {/* 编辑按钮 */}
                  <View
                    className="flex flex-col items-center"
                    onClick={() => openEditDialog(product)}
                  >
                    <Pencil size={24} color="#3b82f6" />
                    <Text className="text-xs mt-1 text-blue-500">编辑</Text>
                  </View>

                  {/* 删除按钮 */}
                  <View
                    className="flex flex-col items-center"
                    onClick={() => handleDeleteProduct(product)}
                  >
                    <Trash2 size={24} color="#ef4444" />
                    <Text className="text-xs mt-1 text-red-500">删除</Text>
                  </View>
                  </View>
                )}
              </CardContent>
            </Card>
          ))}
          {getFilteredProducts().length === 0 && (
            <View className="text-center py-8">
              <Package size={48} className="mx-auto mb-4" color="#9ca3af" />
              <Text className="text-gray-400">
                {products.length === 0 ? '暂无商品，点击上方按钮添加' : '未找到匹配的商品'}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* 收款统计 */}
      {activeTab === 'revenue' && (
        <View className="px-4 mt-4">
          <Card>
            <CardContent className="p-4">
              <View className="text-center py-8">
                <DollarSign size={48} className="mx-auto mb-4" color="#dc2626" />
                <Text className="block text-3xl font-bold text-red-600">
                  ¥{dailyRevenue?.total_revenue || '0.00'}
                </Text>
                <Text className="block text-sm text-gray-500 mt-2">
                  今日累计收款
                </Text>
                <View className="mt-4 pt-4 border-t border-gray-100">
                  <Text className="block text-gray-600">
                    有效订单: {dailyRevenue?.order_count || 0} 笔
                  </Text>
                </View>
              </View>
            </CardContent>
          </Card>
          
          <View className="mt-4">
            <Button className="w-full" onClick={goToOrders}>
              查看所有订单
            </Button>
          </View>
        </View>
      )}

      {/* 收款码设置 */}
      {activeTab === 'payment' && (
        <View className="px-4 mt-4">
          <Card>
            <CardContent className="p-6">
              <View className="flex items-center gap-2 mb-4">
                <QrCode size={24} color="#dc2626" />
                <Text className="text-lg font-semibold">收款码设置</Text>
              </View>
              
              <Text className="block text-sm text-gray-500 mb-4">
                上传您的微信/支付宝收款码，用户下单时将显示此二维码进行扫码支付
              </Text>

              {/* 收款码展示/上传区域 */}
              <View className="flex flex-col items-center">
                {paymentQrUrl ? (
                  <View className="relative">
                    <View className="w-56 h-56 rounded-lg overflow-hidden border-2 border-gray-200">
                      <Image
                        src={paymentQrUrl}
                        className="w-full h-full"
                        mode="aspectFit"
                      />
                    </View>
                    <View className="absolute -bottom-2 -right-2">
                      <Button
                        size="sm"
                        onClick={uploadPaymentQrCode}
                        disabled={uploadingQr}
                      >
                        <Upload size={14} color="#fff" className="mr-1" />
                        {uploadingQr ? '上传中...' : '更换'}
                      </Button>
                    </View>
                  </View>
                ) : (
                  <View
                    className="w-56 h-56 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center bg-gray-50"
                    onClick={uploadPaymentQrCode}
                  >
                    {uploadingQr ? (
                      <Text className="text-gray-500">上传中...</Text>
                    ) : (
                      <>
                        <QrCode size={48} color="#d1d5db" />
                        <Text className="block text-sm text-gray-500 mt-2">
                          点击上传收款码
                        </Text>
                        <Text className="block text-xs text-gray-400 mt-1">
                          支持微信/支付宝收款码
                        </Text>
                      </>
                    )}
                  </View>
                )}
              </View>

              {/* 使用说明 */}
              <View className="mt-6 pt-4 border-t border-gray-100">
                <Text className="block text-sm font-medium mb-2">使用说明：</Text>
                <Text className="block text-sm text-gray-500 leading-relaxed">
                  1. 用户下单后将显示此收款码{'\n'}
                  2. 用户扫码支付后点击&quot;已支付&quot;按钮{'\n'}
                  3. 您在订单管理中确认收款即可{'\n'}
                  4. 建议使用固定金额收款码以避免漏付
                </Text>
              </View>
            </CardContent>
          </Card>
        </View>
      )}

      {/* 店铺设置 */}
      {activeTab === 'settings' && (
        <View className="px-4 mt-4 mb-16">
          <Card>
            <CardContent className="p-4">
              <View className="flex items-center gap-2 mb-4">
                <Settings size={24} color="#dc2626" />
                <Text className="text-lg font-semibold">店铺设置</Text>
              </View>

              <View className="space-y-4">
                {/* 店铺名称 */}
                <View>
                  <Text className="block text-sm font-semibold mb-2">店铺名称 *</Text>
                  <View className="bg-gray-50 rounded-lg px-4 py-3">
                    <Input
                      className="bg-transparent w-full"
                      placeholder="请输入店铺名称"
                      value={shopSettings.name}
                      onInput={(e) => setShopSettings({ ...shopSettings, name: e.detail.value })}
                    />
                  </View>
                </View>

                {/* 联系电话 */}
                <View>
                  <Text className="block text-sm font-semibold mb-2">联系电话</Text>
                  <View className="bg-gray-50 rounded-lg px-4 py-3">
                    <Input
                      className="bg-transparent w-full"
                      type="number"
                      placeholder="请输入联系电话（可选）"
                      value={shopSettings.phone}
                      onInput={(e) => setShopSettings({ ...shopSettings, phone: e.detail.value })}
                    />
                  </View>
                </View>

                {/* 店铺简介 */}
                <View>
                  <Text className="block text-sm font-semibold mb-2">店铺简介</Text>
                  <View className="bg-gray-50 rounded-lg px-4 py-3">
                    <Input
                      className="bg-transparent w-full"
                      placeholder="请输入店铺简介（可选）"
                      value={shopSettings.description}
                      onInput={(e) => setShopSettings({ ...shopSettings, description: e.detail.value })}
                    />
                  </View>
                </View>
              </View>

              <View className="mt-6">
                <Button 
                  className="w-full" 
                  onClick={saveShopSettings}
                  disabled={loading}
                >
                  {loading ? '保存中...' : '保存设置'}
                </Button>
              </View>
            </CardContent>
          </Card>

          {/* 账号信息 */}
          <Card className="mt-4">
            <CardContent className="p-4">
              <Text className="block text-sm font-semibold mb-3">账号信息</Text>
              <View className="space-y-2">
                <View className="flex justify-between">
                  <Text className="text-sm text-gray-500">登录账号</Text>
                  <Text className="text-sm">{merchantInfo?.username}</Text>
                </View>
                <View className="flex justify-between">
                  <Text className="text-sm text-gray-500">账号类型</Text>
                  <Text className="text-sm">{merchantInfo?.account_type === 'master' ? '母账号' : '子账号'}</Text>
                </View>
              </View>
            </CardContent>
          </Card>

          {/* 退出登录 */}
          <Card className="mt-4">
            <CardContent className="p-4">
              <View 
                className="flex items-center justify-center py-2"
                onClick={handleLogout}
              >
                <LogOut size={20} color="#ef4444" className="mr-2" />
                <Text className="text-red-500">退出登录</Text>
              </View>
            </CardContent>
          </Card>
        </View>
      )}

      {/* 账号管理（仅母账号） */}
      {activeTab === 'accounts' && merchantInfo.account_type === 'master' && (
        <View className="px-4 mt-4">
          <Button className="w-full mb-4" onClick={() => setCreateAccountDialog(true)}>
            <Plus size={16} color="#fff" className="mr-1" />
            创建子账号
          </Button>

          {subAccounts.map((account) => (
            <Card key={account.id} className="mb-3">
              <CardContent className="p-4">
                <View className="flex items-center justify-between">
                  <View>
                    <Text className="font-semibold">{account.name}</Text>
                    <Text className="block text-sm text-gray-500 mt-1">
                      账号: {account.username}
                    </Text>
                    <Text className="block text-xs text-gray-400 mt-1">
                      创建时间: {new Date(account.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => deleteSubAccount(account.id)}
                  >
                    <Trash2 size={16} color="#dc2626" />
                  </Button>
                </View>
              </CardContent>
            </Card>
          ))}

          {subAccounts.length === 0 && (
            <View className="text-center py-8">
              <Users size={48} className="mx-auto mb-4" color="#9ca3af" />
              <Text className="text-gray-400">暂无子账号</Text>
            </View>
          )}
        </View>
      )}

      {/* 新增商品弹窗 */}
      <Dialog open={addProductDialog} onOpenChange={setAddProductDialog}>
        <DialogContent>
          <DialogHeader>
            <Text className="text-lg font-bold">新增商品</Text>
          </DialogHeader>

          <View className="space-y-4 py-4">
            <View>
              <Text className="block text-sm font-semibold mb-2">商品名称 *</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  placeholder="请输入商品名称"
                  value={productForm.name}
                  onInput={(e) => setProductForm({ ...productForm, name: e.detail.value })}
                />
              </View>
            </View>

            <View className="flex gap-3">
              <View className="flex-1">
                <Text className="block text-sm font-semibold mb-2">价格(元) *</Text>
                <View className="bg-gray-50 rounded-lg px-4 py-3">
                  <Input
                    className="bg-transparent w-full"
                    type="digit"
                    placeholder="0.00"
                    value={productForm.price}
                    onInput={(e) => setProductForm({ ...productForm, price: e.detail.value })}
                  />
                </View>
              </View>

              <View className="flex-1">
                <Text className="block text-sm font-semibold mb-2">库存 *</Text>
                <View className="bg-gray-50 rounded-lg px-4 py-3">
                  <Input
                    className="bg-transparent w-full"
                    type="number"
                    placeholder="0"
                    value={productForm.stock}
                    onInput={(e) => setProductForm({ ...productForm, stock: e.detail.value })}
                  />
                </View>
              </View>
            </View>

            <View>
              <Text className="block text-sm font-semibold mb-2">分类</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  placeholder="如：主食、小吃、饮料"
                  value={productForm.category}
                  onInput={(e) => setProductForm({ ...productForm, category: e.detail.value })}
                />
              </View>
            </View>

            <View>
              <Text className="block text-sm font-semibold mb-2">描述</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  placeholder="商品描述（可选）"
                  value={productForm.description}
                  onInput={(e) => setProductForm({ ...productForm, description: e.detail.value })}
                />
              </View>
            </View>

            {/* 商品图片上传 */}
            <View>
              <Text className="block text-sm font-semibold mb-2">商品图片</Text>
              <View className="flex flex-wrap gap-2">
                {productForm.images.map((url, index) => (
                  <View key={index} className="relative w-16 h-16">
                    <Image
                      src={url}
                      className="w-full h-full rounded-lg"
                      mode="aspectFill"
                    />
                    <View
                      className="absolute -top-1 -right-1 bg-red-500 rounded-full p-1"
                      onClick={() => removeProductImage(index, 'add')}
                    >
                      <X size={12} color="#fff" />
                    </View>
                  </View>
                ))}
                {productForm.images.length < 5 && (
                  <View
                    className="w-16 h-16 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center bg-gray-50"
                    onClick={() => uploadProductImage('add')}
                  >
                    {uploadingImage ? (
                      <Text className="text-xs text-gray-500">上传中</Text>
                    ) : (
                      <Plus size={20} color="#9ca3af" />
                    )}
                  </View>
                )}
              </View>
              <Text className="block text-xs text-gray-400 mt-1">最多上传5张图片</Text>
            </View>
          </View>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAddProductDialog(false)}>
              取消
            </Button>
            <Button onClick={handleAddProduct} disabled={loading}>
              {loading ? '添加中...' : '添加'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 编辑商品弹窗 */}
      <Dialog open={editProductDialog} onOpenChange={setEditProductDialog}>
        <DialogContent>
          <DialogHeader>
            <Text className="text-lg font-bold">编辑商品</Text>
          </DialogHeader>

          <View className="space-y-4 py-4">
            <View>
              <Text className="block text-sm font-semibold mb-2">商品名称 *</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  placeholder="请输入商品名称"
                  value={editForm.name}
                  onInput={(e) => setEditForm({ ...editForm, name: e.detail.value })}
                />
              </View>
            </View>

            <View className="flex gap-3">
              <View className="flex-1">
                <Text className="block text-sm font-semibold mb-2">价格(元) *</Text>
                <View className="bg-gray-50 rounded-lg px-4 py-3">
                  <Input
                    className="bg-transparent w-full"
                    type="digit"
                    placeholder="0.00"
                    value={editForm.price}
                    onInput={(e) => setEditForm({ ...editForm, price: e.detail.value })}
                  />
                </View>
              </View>

              <View className="flex-1">
                <Text className="block text-sm font-semibold mb-2">库存 *</Text>
                <View className="bg-gray-50 rounded-lg px-4 py-3">
                  <Input
                    className="bg-transparent w-full"
                    type="number"
                    placeholder="0"
                    value={editForm.stock}
                    onInput={(e) => setEditForm({ ...editForm, stock: e.detail.value })}
                  />
                </View>
              </View>
            </View>

            <View>
              <Text className="block text-sm font-semibold mb-2">分类</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  placeholder="如：主食、小吃、饮料"
                  value={editForm.category}
                  onInput={(e) => setEditForm({ ...editForm, category: e.detail.value })}
                />
              </View>
            </View>

            <View>
              <Text className="block text-sm font-semibold mb-2">描述</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  placeholder="商品描述（可选）"
                  value={editForm.description}
                  onInput={(e) => setEditForm({ ...editForm, description: e.detail.value })}
                />
              </View>
            </View>

            {/* 商品图片上传 */}
            <View>
              <Text className="block text-sm font-semibold mb-2">商品图片</Text>
              <View className="flex flex-wrap gap-2">
                {editForm.images.map((url, index) => (
                  <View key={index} className="relative w-16 h-16">
                    <Image
                      src={url}
                      className="w-full h-full rounded-lg"
                      mode="aspectFill"
                    />
                    <View
                      className="absolute -top-1 -right-1 bg-red-500 rounded-full p-1"
                      onClick={() => removeProductImage(index, 'edit')}
                    >
                      <X size={12} color="#fff" />
                    </View>
                  </View>
                ))}
                {editForm.images.length < 5 && (
                  <View
                    className="w-16 h-16 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center bg-gray-50"
                    onClick={() => uploadProductImage('edit')}
                  >
                    {uploadingEditImage ? (
                      <Text className="text-xs text-gray-500">上传中</Text>
                    ) : (
                      <Plus size={20} color="#9ca3af" />
                    )}
                  </View>
                )}
              </View>
              <Text className="block text-xs text-gray-400 mt-1">最多上传5张图片</Text>
            </View>
          </View>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditProductDialog(false)}>
              取消
            </Button>
            <Button onClick={handleEditProduct} disabled={loading}>
              {loading ? '保存中...' : '保存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 创建子账号弹窗 */}
      <Dialog open={createAccountDialog} onOpenChange={setCreateAccountDialog}>
        <DialogContent>
          <DialogHeader>
            <Text className="text-lg font-bold">创建子账号</Text>
          </DialogHeader>

          <View className="space-y-4 py-4">
            <View>
              <Text className="block text-sm font-semibold mb-2">用户名</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  placeholder="请输入用户名"
                  value={newAccount.username}
                  onInput={(e) => setNewAccount({ ...newAccount, username: e.detail.value })}
                />
              </View>
            </View>

            <View>
              <Text className="block text-sm font-semibold mb-2">密码</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  password
                  placeholder="请输入密码"
                  value={newAccount.password}
                  onInput={(e) => setNewAccount({ ...newAccount, password: e.detail.value })}
                />
              </View>
            </View>

            <View>
              <Text className="block text-sm font-semibold mb-2">显示名称</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  placeholder="请输入显示名称"
                  value={newAccount.name}
                  onInput={(e) => setNewAccount({ ...newAccount, name: e.detail.value })}
                />
              </View>
            </View>
          </View>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateAccountDialog(false)}>
              取消
            </Button>
            <Button onClick={createSubAccount} disabled={loading}>
              {loading ? '创建中...' : '创建'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </View>
  )
}
