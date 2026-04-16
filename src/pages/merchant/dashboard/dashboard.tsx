import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { TrendingUp, TrendingDown, DollarSign, ShoppingBag, Star, Package, Clock, ArrowUpRight, ArrowDownRight, Plus, ClipboardList, QrCode, Settings, CircleAlert } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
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
    const change = ((stats.today.orders - stats.yesterday.orders) / stats.yesterday.orders * 100).toFixed(1)
    return change
  }

  if (loading) {
    return (
      <View className="min-h-screen bg-gray-50 p-4">
        <Skeleton className="h-32 w-full mb-4" />
        <View className="grid grid-cols-2 gap-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </View>
      </View>
    )
  }

  if (!stats) return null

  const revenueChange = parseFloat(getRevenueChange())
  const orderChange = parseFloat(getOrderChange())

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 待处理订单提醒 */}
      {stats.pendingCount > 0 && (
        <Card className="mx-4 mt-4 bg-gradient-to-r from-orange-500 to-orange-600">
          <CardContent className="p-4">
            <View className="flex items-center justify-between">
              <View className="flex items-center gap-3">
                <View className="w-10 h-10 rounded-full bg-white bg-opacity-20 flex items-center justify-center">
                  <CircleAlert size={24} color="#fff" />
                </View>
                <View>
                  <Text className="text-white font-semibold">有待处理订单</Text>
                  <Text className="text-white text-opacity-80 text-sm mt-1">
                    {stats.pendingCount} 个订单待确认
                  </Text>
                </View>
              </View>
              <Button
                size="sm"
                className="bg-white text-orange-600"
                onClick={() => Taro.navigateTo({ url: '/pages/merchant/orders/orders?status=pending' })}
              >
                去处理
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
            <View
              className="flex flex-col items-center"
              onClick={() => Taro.navigateTo({ url: '/pages/merchant/manage/manage' })}
            >
              <View className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mb-2">
                <Plus size={24} color="#3b82f6" />
              </View>
              <Text className="text-xs text-gray-600">添加商品</Text>
            </View>
            <View
              className="flex flex-col items-center"
              onClick={() => Taro.navigateTo({ url: '/pages/merchant/orders/orders' })}
            >
              <View className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-2">
                <ClipboardList size={24} color="#dc2626" />
              </View>
              <Text className="text-xs text-gray-600">处理订单</Text>
            </View>
            <View
              className="flex flex-col items-center"
              onClick={() => Taro.navigateTo({ url: '/pages/merchant/manage/manage' })}
            >
              <View className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mb-2">
                <QrCode size={24} color="#22c55e" />
              </View>
              <Text className="text-xs text-gray-600">收款码</Text>
            </View>
            <View
              className="flex flex-col items-center"
              onClick={() => Taro.navigateTo({ url: '/pages/merchant/manage/manage' })}
            >
              <View className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center mb-2">
                <Settings size={24} color="#8b5cf6" />
              </View>
              <Text className="text-xs text-gray-600">店铺设置</Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 今日概览卡片 */}
      <Card className="mx-4 mt-4 bg-gradient-to-r from-red-500 to-red-600">
        <CardContent className="p-4">
          <View className="flex items-center justify-between">
            <View>
              <Text className="text-white text-opacity-80 text-sm">今日营业额</Text>
              <Text className="text-3xl font-bold text-white mt-1">
                ¥{stats.today.revenue}
              </Text>
              <View className="flex items-center mt-2">
                {revenueChange >= 0 ? (
                  <ArrowUpRight size={16} color="#fff" />
                ) : (
                  <ArrowDownRight size={16} color="#fff" />
                )}
                <Text className="text-white text-sm ml-1">
                  {revenueChange >= 0 ? '+' : ''}{revenueChange}% 较昨日
                </Text>
              </View>
            </View>
            <View className="w-16 h-16 rounded-full bg-white bg-opacity-20 flex items-center justify-center">
              <DollarSign size={32} color="#fff" />
            </View>
          </View>
          
          <View className="flex justify-around mt-4 pt-4 border-t border-white border-opacity-20">
            <View className="text-center">
              <Text className="text-white text-lg font-bold">{stats.today.orders}</Text>
              <Text className="text-white text-opacity-80 text-xs mt-1">订单数</Text>
            </View>
            <View className="text-center">
              <Text className="text-white text-lg font-bold">{stats.today.customers}</Text>
              <Text className="text-white text-opacity-80 text-xs mt-1">顾客数</Text>
            </View>
            <View className="text-center">
              <Text className="text-white text-lg font-bold">¥{stats.today.avgOrderValue}</Text>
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
            <View className={`flex items-center ${orderChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              <Text className="text-sm">{orderChange >= 0 ? '+' : ''}{orderChange}%</Text>
            </View>
          </View>
          <View className="flex justify-between text-center">
            <View>
              <Text className="text-gray-500 text-xs">今日</Text>
              <Text className="text-lg font-bold mt-1">{stats.today.orders}</Text>
            </View>
            <View>
              <Text className="text-gray-500 text-xs">昨日</Text>
              <Text className="text-lg font-bold mt-1">{stats.yesterday.orders}</Text>
            </View>
            <View>
              <Text className="text-gray-500 text-xs">本周</Text>
              <Text className="text-lg font-bold mt-1">{stats.week.orders}</Text>
            </View>
            <View>
              <Text className="text-gray-500 text-xs">本月</Text>
              <Text className="text-lg font-bold mt-1">{stats.month.orders}</Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 销售额统计 */}
      <View className="grid grid-cols-2 gap-3 px-4 mt-4">
        <Card>
          <CardContent className="p-4">
            <View className="flex items-center gap-2 mb-2">
              <View className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                <ShoppingBag size={16} color="#3b82f6" />
              </View>
              <Text className="text-sm text-gray-500">本周销售</Text>
            </View>
            <Text className="text-xl font-bold">¥{stats.week.revenue}</Text>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <View className="flex items-center gap-2 mb-2">
              <View className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                <Star size={16} color="#8b5cf6" />
              </View>
              <Text className="text-sm text-gray-500">本月销售</Text>
            </View>
            <Text className="text-xl font-bold">¥{stats.month.revenue}</Text>
          </CardContent>
        </Card>
      </View>

      {/* 热销商品 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View className="flex items-center justify-between mb-4">
            <View className="flex items-center gap-2">
              <Package size={20} color="#dc2626" />
              <Text className="font-semibold">热销商品</Text>
            </View>
            <Text className="text-xs text-gray-500">TOP 5</Text>
          </View>
          
          {stats.topProducts.map((product, index) => (
            <View key={product.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
              <View className="flex items-center gap-3">
                <View
                  className={`w-6 h-6 rounded-full flex items-center justify-center ${
                    index < 3 ? 'bg-red-600' : 'bg-gray-300'
                  }`}
                >
                  <Text className="text-xs text-white font-bold">{index + 1}</Text>
                </View>
                <Text className="text-sm">{product.name}</Text>
              </View>
              <View className="text-right">
                <Text className="text-sm font-bold text-red-600">¥{product.revenue}</Text>
                <Text className="text-xs text-gray-500">{product.sales}件</Text>
              </View>
            </View>
          ))}
          
          {stats.topProducts.length === 0 && (
            <View className="text-center py-8">
              <Text className="text-gray-400">暂无销售数据</Text>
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
              className="text-xs text-red-600"
              onClick={() => Taro.navigateTo({ url: '/pages/merchant/orders/orders' })}
            >
              查看全部
            </Text>
          </View>
          
          {stats.recentOrders.map((order) => (
            <View key={order.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
              <View>
                <Text className="text-sm">订单号: {order.id.slice(0, 8)}...</Text>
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
                <Text className="text-sm font-bold">¥{order.total_amount}</Text>
                <Text className="text-xs text-gray-500">{order.status}</Text>
              </View>
            </View>
          ))}
          
          {stats.recentOrders.length === 0 && (
            <View className="text-center py-8">
              <Text className="text-gray-400">暂无订单</Text>
            </View>
          )}
        </CardContent>
      </Card>
    </View>
  )
}
