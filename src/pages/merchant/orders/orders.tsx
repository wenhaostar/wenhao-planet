import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { ClipboardList, RefreshCw } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Network } from '@/network'

interface Order {
  id: string
  order_no: string
  user_id: string
  status: string
  total_amount: string
  created_at: string
  order_items: Array<{
    product_name: string
    quantity: number
    price: string
  }>
}

const statusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  pending: { label: '待支付', variant: 'secondary' },
  paid: { label: '已支付', variant: 'default' },
  shipped: { label: '已发货', variant: 'outline' },
  completed: { label: '已完成', variant: 'default' },
  cancelled: { label: '已取消', variant: 'destructive' }
}

export default function MerchantOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    loadOrders()
    // 5秒轮询一次
    const timer = setInterval(loadOrders, 5000)
    return () => clearInterval(timer)
  }, [statusFilter])

  const loadOrders = async () => {
    try {
      const token = Taro.getStorageSync('merchantToken')
      if (!token) {
        Taro.redirectTo({ url: '/pages/merchant/login/login' })
        return
      }

      const res = await Network.request({
        url: '/api/merchant/orders',
        method: 'GET',
        data: statusFilter === 'all' ? {} : { status: statusFilter }
      })

      console.log('商家订单列表响应:', res.data)
      if (res.data?.data) {
        setOrders(res.data.data)
      }
    } catch (error) {
      console.error('加载订单失败:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const handleRefresh = () => {
    setRefreshing(true)
    loadOrders()
  }

  const getStatusBadge = (status: string) => {
    const config = statusConfig[status] || { label: status, variant: 'outline' as const }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const confirmPayment = async (orderId: string) => {
    try {
      const res = await Network.request({
        url: `/api/merchant/orders/${orderId}/confirm-payment`,
        method: 'PUT'
      })

      if (res.data?.code === 200) {
        Taro.showToast({ title: '确认成功', icon: 'success' })
        loadOrders()
      }
    } catch (error) {
      console.error('确认收款失败:', error)
      Taro.showToast({ title: '操作失败', icon: 'none' })
    }
  }

  const markShipped = async (orderId: string) => {
    try {
      const res = await Network.request({
        url: `/api/merchant/orders/${orderId}/mark-shipped`,
        method: 'PUT'
      })

      if (res.data?.code === 200) {
        Taro.showToast({ title: '已标记发货', icon: 'success' })
        loadOrders()
      }
    } catch (error) {
      console.error('标记发货失败:', error)
      Taro.showToast({ title: '操作失败', icon: 'none' })
    }
  }

  const logout = () => {
    Taro.showModal({
      title: '提示',
      content: '是否退出登录？',
      success: (res) => {
        if (res.confirm) {
          Taro.removeStorageSync('merchantToken')
          Taro.removeStorageSync('merchantInfo')
          Taro.redirectTo({ url: '/pages/merchant/login/login' })
        }
      }
    })
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 顶部栏 */}
      <View className="bg-white px-4 py-3 flex items-center justify-between border-b border-gray-200">
        <Text className="text-lg font-bold">订单管理</Text>
        <View className="flex items-center gap-3">
          <RefreshCw
            size={20}
            color={refreshing ? '#d1d5db' : '#6b7280'}
            onClick={handleRefresh}
            className={refreshing ? 'animate-spin' : ''}
          />
          <Button variant="ghost" size="sm" onClick={logout}>
            退出
          </Button>
        </View>
      </View>

      {/* 状态筛选 */}
      <View className="bg-white px-4 py-2">
        <Tabs value={statusFilter} onValueChange={setStatusFilter}>
          <TabsList>
            <TabsTrigger value="all">全部</TabsTrigger>
            <TabsTrigger value="pending">待支付</TabsTrigger>
            <TabsTrigger value="paid">已支付</TabsTrigger>
            <TabsTrigger value="shipped">已发货</TabsTrigger>
          </TabsList>
        </Tabs>
      </View>

      {/* 订单列表 */}
      <View className="p-4 space-y-3">
        {loading ? (
          <View className="flex flex-col items-center justify-center py-20">
            <Text className="text-gray-500">加载中...</Text>
          </View>
        ) : orders.length === 0 ? (
          <View className="flex flex-col items-center justify-center py-20">
            <ClipboardList size={64} color="#d1d5db" />
            <Text className="block text-gray-500 mt-4">暂无订单</Text>
          </View>
        ) : (
          orders.map((order) => (
            <Card key={order.id}>
              <CardContent className="p-4">
                <View className="flex items-center justify-between mb-3">
                  <View>
                    <Text className="text-xs text-gray-500">订单号: {order.order_no}</Text>
                    <Text className="text-xs text-gray-400">用户: {order.user_id}</Text>
                  </View>
                  {getStatusBadge(order.status)}
                </View>

                <View className="space-y-2 mb-3">
                  {order.order_items?.map((item, index) => (
                    <View key={index} className="flex justify-between text-sm">
                      <Text className="text-gray-700">{item.product_name} x{item.quantity}</Text>
                      <Text className="text-gray-600">¥{item.price}</Text>
                    </View>
                  ))}
                </View>

                <View className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <Text className="text-xs text-gray-500">
                    {new Date(order.created_at).toLocaleString('zh-CN')}
                  </Text>
                  <Text className="text-lg font-bold text-red-600">
                    ¥{order.total_amount}
                  </Text>
                </View>

                {/* 操作按钮 */}
                <View className="flex gap-2 mt-3">
                  {order.status === 'paid' && (
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => markShipped(order.id)}
                    >
                      标记发货
                    </Button>
                  )}
                  {order.status === 'pending' && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => confirmPayment(order.id)}
                    >
                      确认收款
                    </Button>
                  )}
                </View>
              </CardContent>
            </Card>
          ))
        )}
      </View>
    </View>
  )
}
