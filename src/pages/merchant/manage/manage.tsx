import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Package, DollarSign, Users, LogOut, Plus, ToggleLeft, ToggleRight, Trash2, Eye, ChartBarBig, Pencil, QrCode, Upload } from 'lucide-react-taro'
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
}

export default function MerchantManage() {
  const [merchantInfo, setMerchantInfo] = useState<MerchantInfo | null>(null)
  const [activeTab, setActiveTab] = useState<'products' | 'revenue' | 'accounts' | 'payment'>('products')
  const [products, setProducts] = useState<Product[]>([])
  const [dailyRevenue, setDailyRevenue] = useState<DailyRevenue | null>(null)
  const [subAccounts, setSubAccounts] = useState<SubAccount[]>([])
  const [paymentQrUrl, setPaymentQrUrl] = useState<string>('')
  const [uploadingQr, setUploadingQr] = useState(false)
  const [loading, setLoading] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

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
    description: ''
  })

  // 编辑商品弹窗
  const [editProductDialog, setEditProductDialog] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [editForm, setEditForm] = useState<ProductFormData>({
    name: '',
    price: '',
    stock: '',
    category: '',
    description: ''
  })

  useEffect(() => {
    const merchant = Taro.getStorageSync('merchantInfo')
    if (!merchant) {
      Taro.redirectTo({ url: '/pages/merchant/login/login' })
      return
    }
    setMerchantInfo(merchant)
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

  const loadProducts = async () => {
    if (!merchantInfo) return
    try {
      const res = await Network.request({
        url: '/api/merchant/products',
        method: 'GET',
        data: { merchantId: merchantInfo.id }
      })
      if (res.data?.code === 200) {
        setProducts(res.data.data || [])
      }
    } catch (error) {
      console.error('加载商品失败:', error)
    }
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
          description: productForm.description
        }
      })
      if (res.data?.code === 200) {
        Taro.showToast({ title: '添加成功', icon: 'success' })
        setAddProductDialog(false)
        setProductForm({ name: '', price: '', stock: '', category: '', description: '' })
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
          description: editForm.description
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
      description: product.description || ''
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
          {/* 新增商品按钮 */}
          <Button className="w-full mb-4" onClick={() => setAddProductDialog(true)}>
            <Plus size={16} color="#fff" className="mr-1" />
            新增商品
          </Button>

          {products.map((product) => (
            <Card key={product.id} className="mb-3">
              <CardContent className="p-4">
                <View className="flex items-center gap-3">
                  {product.images?.[0] ? (
                    <Image
                      src={product.images[0]}
                      className="w-16 h-16 rounded-lg"
                      mode="aspectFill"
                    />
                  ) : (
                    <View className="w-16 h-16 rounded-lg bg-gray-200 flex items-center justify-center">
                      <Package size={24} color="#9ca3af" />
                    </View>
                  )}
                  <View className="flex-1">
                    <Text className="font-semibold">{product.name}</Text>
                    <Text className="block text-sm text-gray-500 mt-1">
                      库存: {product.stock}
                    </Text>
                    <Text className="block text-red-600 font-bold mt-1">
                      ¥{product.price}
                    </Text>
                  </View>
                </View>

                {/* 操作按钮 */}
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
              </CardContent>
            </Card>
          ))}
          {products.length === 0 && (
            <View className="text-center py-8">
              <Package size={48} className="mx-auto mb-4" color="#9ca3af" />
              <Text className="text-gray-400">暂无商品，点击上方按钮添加</Text>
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
