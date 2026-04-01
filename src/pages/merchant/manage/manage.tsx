import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Package, DollarSign, Users, LogOut, Plus, ToggleLeft, ToggleRight, Trash2, Eye, ChartBarBig } from 'lucide-react-taro'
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
}

interface Product {
  id: string
  name: string
  price: string
  stock: number
  is_active: boolean
  images: string[]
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

export default function MerchantManage() {
  const [merchantInfo, setMerchantInfo] = useState<MerchantInfo | null>(null)
  const [activeTab, setActiveTab] = useState<'products' | 'revenue' | 'accounts'>('products')
  const [products, setProducts] = useState<Product[]>([])
  const [dailyRevenue, setDailyRevenue] = useState<DailyRevenue | null>(null)
  const [subAccounts, setSubAccounts] = useState<SubAccount[]>([])
  const [loading, setLoading] = useState(false)
  
  // 创建子账号弹窗
  const [createAccountDialog, setCreateAccountDialog] = useState(false)
  const [newAccount, setNewAccount] = useState({ username: '', password: '', name: '' })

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
      if (merchantInfo.account_type === 'master') {
        loadSubAccounts()
      }
    }
  }, [merchantInfo])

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
        loadProducts()
      }
    } catch (error) {
      console.error('更新商品状态失败:', error)
      Taro.showToast({ title: '操作失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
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
        {merchantInfo.account_type === 'master' && (
          <View
            className={`flex-1 py-2 text-center rounded ${activeTab === 'accounts' ? 'bg-red-600 text-white' : 'text-gray-600'}`}
            onClick={() => setActiveTab('accounts')}
          >
            <Text>账号管理</Text>
          </View>
        )}
      </View>

      {/* 商品管理 */}
      {activeTab === 'products' && (
        <View className="px-4 mt-4">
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
                  <View
                    className="flex flex-col items-center gap-2"
                    onClick={() => toggleProductStatus(product)}
                  >
                    {product.is_active ? (
                      <ToggleRight size={32} color="#22c55e" />
                    ) : (
                      <ToggleLeft size={32} color="#9ca3af" />
                    )}
                    <Text className={`text-xs ${product.is_active ? 'text-green-600' : 'text-gray-500'}`}>
                      {product.is_active ? '已上架' : '已下架'}
                    </Text>
                  </View>
                </View>
              </CardContent>
            </Card>
          ))}
          {products.length === 0 && (
            <View className="text-center py-8">
              <Text className="text-gray-400">暂无商品</Text>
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
