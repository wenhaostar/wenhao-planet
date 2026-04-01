import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { ClipboardList } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Network } from '@/network'

interface Order {
  id: string
  order_no: string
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

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [allOrders, setAllOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [currentStatus, setCurrentStatus] = useState<string>('all')

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params
    if (params?.status) {
      setCurrentStatus(params.status)
    }
    loadOrders()
  }, [])

  useEffect(() => {
    if (currentStatus === 'all') {
      setOrders(allOrders)
    } else {
      setOrders(allOrders.filter(o => o.status === currentStatus))
    }
  }, [currentStatus, allOrders])

  const loadOrders = async () => {
    try {
      setLoading(true)
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      const res = await Network.request({
        url: '/api/orders',
        method: 'GET',
        data: { user_id: userId }
      })
      console.log('订单列表响应:', res.data)
      if (res.data?.data) {
        setAllOrders(res.data.data)
        const params = Taro.getCurrentInstance().router?.params
        if (params?.status) {
          setOrders(res.data.data.filter((o: Order) => o.status === params.status))
        } else {
          setOrders(res.data.data)
        }
      }
    } catch (error) {
      console.error('加载订单失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const config = statusConfig[status] || { label: status, variant: 'outline' as const }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const goToDetail = (orderId: string) => {
    Taro.navigateTo({ url: `/pages/order-detail/order-detail?id=${orderId}` })
  }

  const goToPayment = (orderId: string, e: any) => {
    e.stopPropagation()
    Taro.navigateTo({ url: `/pages/payment/payment?id=${orderId}` })
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 状态筛选 */}
      <View className="bg-white px-4 py-3 sticky top-0 z-10">
        <Tabs value={currentStatus} onValueChange={setCurrentStatus}>
          <TabsList>
            <TabsTrigger value="all">全部</TabsTrigger>
            <TabsTrigger value="pending">待支付</TabsTrigger>
            <TabsTrigger value="paid">已支付</TabsTrigger>
            <TabsTrigger value="completed">已完成</TabsTrigger>
          </TabsList>
        </Tabs>
      </View>

      {loading ? (
        <View className="flex flex-col items-center justify-center py-20">
          <Text className="text-gray-500">加载中...</Text>
        </View>
      ) : orders.length === 0 ? (
        <View className="flex flex-col items-center justify-center py-20">
          <ClipboardList size={64} color="#d1d5db" />
          <Text className="block text-gray-500 mt-4">
            {currentStatus === 'all' ? '暂无订单' : `暂无${statusConfig[currentStatus]?.label || ''}订单`}
          </Text>
        </View>
      ) : (
        <View className="p-4 space-y-3">
          {orders.map((order) => (
            <Card
              key={order.id}
              className="cursor-pointer"
              onClick={() => goToDetail(order.id)}
            >
              <CardContent className="p-4">
                <View className="flex items-center justify-between mb-3">
                  <Text className="text-xs text-gray-500">订单号: {order.order_no}</Text>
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

                {order.status === 'pending' && (
                  <View className="mt-3 flex justify-end">
                    <Badge
                      className="cursor-pointer"
                      onClick={(e) => goToPayment(order.id, e)}
                    >
                      去支付
                    </Badge>
                  </View>
                )}
              </CardContent>
            </Card>
          ))}
        </View>
      )}
    </View>
  )
}
