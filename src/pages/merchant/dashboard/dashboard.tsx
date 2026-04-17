import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { TrendingUp, TrendingDown, DollarSign, ShoppingBag, Star, Package, Clock, ArrowUpRight, ArrowDownRight, Plus, ClipboardList, QrCode, Settings, CircleAlert, RefreshCw, ChevronRight } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Network } from '@/network'

interface DashboardStats {
  today: {
    revenue: string
    orders: number
    customers: number
    avgOrderValue: string
  }
  yesterday: {
    revenue: string
    orders: number
  }
  week: {
    revenue: string
    orders: number
  }
  month: {
    revenue: string
    orders: number
  }
  pendingCount: number
  topProducts: Array<{
    id: string
    name: string
    sales: number
    revenue: string
  }>
  recentOrders: Array<{
    id: string
    created_at: string
    total_amount: string
    status: string
  }>
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<DashboardStats | null>(null)

  useEffect(() => {
    const merchant = Taro.getStorageSync('merchantInfo')
    if (!merchant) {
      Taro.redirectTo({ url: '/pages/merchant/login/login' })
      return
    }
    loadDashboard()
  }, [])

  Taro.useDidShow(() => {
    loadDashboard()
  })

  const loadDashboard = async () => {
    const merchant = Taro.getStorageSync('merchantInfo')
    if (!merchant) return
    
    try {
      setLoading(true)
      const res = await Network.request({
        url: '/api/merchant/dashboard',
        method: 'GET',
        data: { merchantId: merchant.id }
      })
      if (res.data?.code === 200) {
        setStats(res.data.data)
      }
    } catch (error) {
      console.error('加载仪表盘数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const getRevenueChange = () => {
    if (!stats || parseFloat(stats.yesterday.revenue) === 0) return '0'
    const today = parseFloat(stats.today.revenue)
    const yesterday = parseFloat(stats.yesterday.revenue)
    return ((today - yesterday) / yesterday * 100).toFixed(1)
  }

  const getOrderChange = () => {
    if (!stats || stats.yesterday.orders === 0) return '0'
    return ((stats.today.orders - stats.yesterday.orders) / stats.yesterday.orders * 100).toFixed(1)
  }

  const goToOrders = (status?: string) => {
    if (status) {
      Taro.navigateTo({ url: `/pages/merchant/orders/orders?status=${status}` })
    } else {
      Taro.navigateTo({ url: '/pages/merchant/orders/orders' })
    }
  }

  if (loading) {
    return (
      <View className="min-h-screen bg-gray-50 p-4">
        <Skeleton className="h-40 w-full mb-4 rounded-xl" />
        <View className="grid grid-cols-2 gap-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </View>
      </View>
    )
  }

  if (!stats) return null

  const revenueChange = parseFloat(getRevenueChange())
  const orderChange = parseFloat(getOrderChange())

  return (
    <View className="min-h-screen bg-gray-50 pb-6">
      {/* 顶部标题栏 */}
      <View className="bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-4">
        <View className="flex items-center justify-between">
          <Text className="text-lg font-bold text-white">商家后台</Text>
          <View className="flex items-center gap-3">
            <View 
              className="flex items-center gap-1 px-2 py-1 bg-white bg-opacity-20 rounded-full"
              onClick={loadDashboard}
            >
              <RefreshCw size={14} color="#fff" />
              <Text className="text-xs text-white">刷新</Text>
            </View>
          </View>
        </View>
      </View>

      {/* 待处理订单提醒 */}
      {stats.pendingCount > 0 && (
        <Card className="mx-4 mt-4 bg-gradient-to-r from-orange-500 to-orange-600 shadow-lg">
          <CardContent className="p-4">
            <View className="flex items-center justify-between">
              <View className="flex items-center gap-3">
                <View className="w-12 h-12 rounded-full bg-white bg-opacity-20 flex items-center justify-center">
                  <CircleAlert size={24} color="#fff" />
                </View>
                <View>
                  <Text className="text-white font-semibold">有待处理订单</Text>
                  <Text className="text-white text-opacity-80 text-sm mt-1">
                    {stats.pendingCount} 个订单待确认收款
                  </Text>
                </View>
              </View>
              <Button
                size="sm"
                className="bg-white text-orange-600"
                onClick={() => goToOrders('pending')}
              >
                <Text className="text-sm font-medium">立即处理</Text>
              </Button>
            </View>
          </CardContent>
        </Card>
      )}

      {/* 快捷操作 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <Text className="font-semibold mb-4">快捷操作</Text>
          <View className="flex justify-around">
            {[
              { icon: Plus, label: '添加商品', color: 'bg-blue-100 text-blue-600', path: '/pages/merchant/manage/manage' },
              { icon: ClipboardList, label: '处理订单', color: 'bg-red-100 text-red-600', path: '/pages/merchant/orders/orders', badge: stats.pendingCount },
              { icon: QrCode, label: '收款码', color: 'bg-green-100 text-green-600', path: '/pages/merchant/manage/manage' },
              { icon: Settings, label: '店铺设置', color: 'bg-purple-100 text-purple-600', path: '/pages/merchant/manage/manage' },
            ].map((item) => (
              <View
                key={item.label}
                className="flex flex-col items-center"
                onClick={() => Taro.navigateTo({ url: item.path })}
              >
                <View className="relative">
                  <View className={`w-12 h-12 rounded-2xl ${item.color} flex items-center justify-center mb-2 shadow-sm`}>
                    <item.icon size={22} color="#ffffff" />
                  </View>
                  {item.badge && item.badge > 0 && (
                    <View className="absolute -top-1 -right-1 bg-red-600 rounded-full w-5 h-5 flex items-center justify-center">
                      <Text className="text-xs text-white">{item.badge > 99 ? '99+' : item.badge}</Text>
                    </View>
                  )}
                </View>
                <Text className="text-xs text-gray-600">{item.label}</Text>
              </View>
            ))}
          </View>
        </CardContent>
      </Card>

      {/* 今日概览卡片 */}
      <Card className="mx-4 mt-4 bg-gradient-to-br from-red-500 to-red-600 shadow-lg">
        <CardContent className="p-5">
          <View className="flex items-start justify-between">
            <View>
              <Text className="text-white text-opacity-80 text-sm">今日营业额</Text>
              <Text className="text-4xl font-bold text-white mt-2">
                ¥{stats.today.revenue}
              </Text>
              <View className="flex items-center mt-3">
                {revenueChange >= 0 ? (
                  <View className="flex items-center bg-white bg-opacity-20 px-2 py-1 rounded-full">
                    <ArrowUpRight size={14} color="#fff" />
                    <Text className="text-white text-sm ml-1">
                      {revenueChange >= 0 ? '+' : ''}{revenueChange}%
                    </Text>
                  </View>
                ) : (
                  <View className="flex items-center bg-white bg-opacity-20 px-2 py-1 rounded-full">
                    <ArrowDownRight size={14} color="#fff" />
                    <Text className="text-white text-sm ml-1">{revenueChange}%</Text>
                  </View>
                )}
                <Text className="text-white text-opacity-80 text-sm ml-2">较昨日</Text>
              </View>
            </View>
            <View className="w-16 h-16 rounded-full bg-white bg-opacity-20 flex items-center justify-center">
              <DollarSign size={32} color="#fff" />
            </View>
          </View>
          
          <View className="flex justify-around mt-5 pt-4 border-t border-white border-opacity-20">
            <View className="text-center">
              <Text className="text-white text-2xl font-bold">{stats.today.orders}</Text>
              <Text className="text-white text-opacity-80 text-xs mt-1">订单数</Text>
            </View>
            <View className="text-center">
              <Text className="text-white text-2xl font-bold">{stats.today.customers}</Text>
              <Text className="text-white text-opacity-80 text-xs mt-1">顾客数</Text>
            </View>
            <View className="text-center">
              <Text className="text-white text-2xl font-bold">¥{stats.today.avgOrderValue}</Text>
              <Text className="text-white text-opacity-80 text-xs mt-1">客单价</Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 订单趋势 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View className="flex items-center justify-between mb-4">
            <View className="flex items-center gap-2">
              {orderChange >= 0 ? (
                <TrendingUp size={20} color="#22c55e" />
              ) : (
                <TrendingDown size={20} color="#ef4444" />
              )}
              <Text className="font-semibold">订单趋势</Text>
            </View>
            <Badge variant={orderChange >= 0 ? 'default' : 'destructive'} className="text-xs">
              {orderChange >= 0 ? '+' : ''}{orderChange}%
            </Badge>
          </View>
          <View className="flex justify-between text-center">
            {[
              { label: '今日', value: stats.today.orders },
              { label: '昨日', value: stats.yesterday.orders },
              { label: '本周', value: stats.week.orders },
              { label: '本月', value: stats.month.orders },
            ].map((item) => (
              <View key={item.label} className="flex flex-col items-center">
                <Text className="text-gray-500 text-xs">{item.label}</Text>
                <Text className="text-xl font-bold mt-1">{item.value}</Text>
              </View>
            ))}
          </View>
        </CardContent>
      </Card>

      {/* 销售额统计 */}
      <View className="grid grid-cols-2 gap-3 px-4 mt-4">
        {[
          { label: '本周销售', value: `¥${stats.week.revenue}`, color: 'bg-blue-100 text-blue-600', icon: ShoppingBag },
          { label: '本月销售', value: `¥${stats.month.revenue}`, color: 'bg-purple-100 text-purple-600', icon: Star },
        ].map((item) => (
          <Card key={item.label}>
            <CardContent className="p-4">
              <View className="flex items-center gap-2 mb-2">
                <View className={`w-8 h-8 rounded-lg ${item.color} flex items-center justify-center`}>
                  <item.icon size={16} color="#ffffff" />
                </View>
                <Text className="text-sm text-gray-500">{item.label}</Text>
              </View>
              <Text className="text-xl font-bold">{item.value}</Text>
            </CardContent>
          </Card>
        ))}
      </View>

      {/* 热销商品 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View className="flex items-center justify-between mb-4">
            <View className="flex items-center gap-2">
              <Package size={20} color="#dc2626" />
              <Text className="font-semibold">热销商品</Text>
            </View>
            <View className="flex items-center gap-1 text-xs text-gray-500">
              <Text>TOP 5</Text>
              <ChevronRight size={14} color="#9ca3af" />
            </View>
          </View>
          
          {stats.topProducts.length > 0 ? (
            <View>
              {stats.topProducts.slice(0, 5).map((product, index) => (
                <View 
                  key={product.id} 
                  className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0"
                  onClick={() => Taro.navigateTo({ url: `/pages/merchant/manage/manage?productId=${product.id}` })}
                >
                  <View className="flex items-center gap-3">
                    <View
                      className={`w-7 h-7 rounded-full flex items-center justify-center ${
                        index === 0 ? 'bg-gradient-to-br from-yellow-400 to-orange-500' : 
                        index === 1 ? 'bg-gradient-to-br from-gray-300 to-gray-400' :
                        index === 2 ? 'bg-gradient-to-br from-amber-600 to-amber-700' :
                        'bg-gray-100'
                      }`}
                    >
                      <Text className="text-xs text-white font-bold">{index + 1}</Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-sm font-medium line-clamp-1">{product.name}</Text>
                      <Text className="text-xs text-gray-500">销量 {product.sales} 件</Text>
                    </View>
                  </View>
                  <Text className="text-base font-bold text-red-600">¥{product.revenue}</Text>
                </View>
              ))}
            </View>
          ) : (
            <View className="text-center py-8">
              <Package size={40} color="#d1d5db" className="mx-auto mb-2" />
              <Text className="text-gray-400 text-sm">暂无销售数据</Text>
            </View>
          )}
        </CardContent>
      </Card>

      {/* 最近订单 */}
      <Card className="mx-4 mt-4 mb-4">
        <CardContent className="p-4">
          <View className="flex items-center justify-between mb-4">
            <View className="flex items-center gap-2">
              <Clock size={20} color="#dc2626" />
              <Text className="font-semibold">最近订单</Text>
            </View>
            <Text 
              className="text-xs text-red-600 flex items-center gap-1"
              onClick={() => goToOrders()}
            >
              查看全部
              <ChevronRight size={12} color="#dc2626" />
            </Text>
          </View>
          
          {stats.recentOrders.length > 0 ? (
            <View>
              {stats.recentOrders.slice(0, 5).map((order) => (
                <View 
                  key={order.id} 
                  className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0"
                  onClick={() => goToOrders()}
                >
                  <View>
                    <View className="flex items-center gap-2">
                      <Text className="text-sm font-medium">订单号: {order.id.slice(-8).toUpperCase()}</Text>
                      <Badge 
                        variant={order.status === 'completed' ? 'default' : 'secondary'}
                        className="text-xs"
                      >
                        {order.status === 'pending' ? '待支付' : 
                         order.status === 'paid_confirm' ? '待确认' :
                         order.status === 'completed' ? '已完成' : order.status}
                      </Badge>
                    </View>
                    <Text className="text-xs text-gray-500 mt-1">
                      {new Date(order.created_at).toLocaleString('zh-CN', { 
                        month: 'numeric', 
                        day: 'numeric', 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </Text>
                  </View>
                  <View className="text-right">
                    <Text className="text-base font-bold text-red-600">¥{order.total_amount}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View className="text-center py-8">
              <ClipboardList size={40} color="#d1d5db" className="mx-auto mb-2" />
              <Text className="text-gray-400 text-sm">暂无订单</Text>
            </View>
          )}
        </CardContent>
      </Card>
    </View>
  )
}
