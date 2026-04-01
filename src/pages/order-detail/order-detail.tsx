import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { MapPin, Clock, Check, X } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Network } from '@/network'

interface OrderItem {
  id: string
  product_id: string
  product_name: string
  quantity: number
  price: string
}

interface Address {
  receiver_name: string
  phone: string
  province: string
  city: string
  district: string
  detail_address: string
}

interface Order {
  id: string
  order_no: string
  total_amount: string
  status: string
  payment_screenshots: string[]
  created_at: string
  address: Address
  items: OrderItem[]
}

const statusMap: Record<string, { label: string; color: string }> = {
  pending: { label: '待支付', color: 'warning' },
  paid: { label: '已支付', color: 'success' },
  shipped: { label: '已发货', color: 'info' },
  completed: { label: '已完成', color: 'success' },
  cancelled: { label: '已取消', color: 'destructive' },
}

export default function OrderDetail() {
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params
    if (params?.id) {
      loadOrder(params.id)
    }
  }, [])

  const loadOrder = async (orderId: string) => {
    try {
      setLoading(true)
      const res = await Network.request({
        url: `/api/orders/${orderId}`,
        method: 'GET'
      })
      console.log('订单详情响应:', res.data)
      if (res.data?.data) {
        setOrder(res.data.data)
      }
    } catch (error) {
      console.error('加载订单失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }

  const getStatusBadge = (status: string) => {
    const config = statusMap[status] || { label: status, color: 'default' }
    return <Badge>{config.label}</Badge>
  }

  const goToPayment = () => {
    Taro.navigateTo({
      url: `/pages/payment/payment?id=${order?.id}`
    })
  }

  if (loading) {
    return (
      <View className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Text className="text-gray-500">加载中...</Text>
      </View>
    )
  }

  if (!order) {
    return (
      <View className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Text className="text-gray-500">订单不存在</Text>
      </View>
    )
  }

  return (
    <View className="min-h-screen bg-gray-50 p-4 pb-20">
      {/* 订单状态 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <View className="flex items-center justify-between">
            <View className="flex items-center gap-2">
              {order.status === 'paid' || order.status === 'completed' ? (
                <View className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                  <Check size={16} color="#fff" />
                </View>
              ) : order.status === 'cancelled' ? (
                <View className="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center">
                  <X size={16} color="#fff" />
                </View>
              ) : (
                <Clock size={24} color="#f59e0b" />
              )}
              <Text className="font-semibold">
                {statusMap[order.status]?.label || order.status}
              </Text>
            </View>
            {getStatusBadge(order.status)}
          </View>
          <Text className="block text-sm text-gray-500 mt-2">
            订单号：{order.order_no}
          </Text>
        </CardContent>
      </Card>

      {/* 收货地址 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <View className="flex items-start gap-3">
            <MapPin size={20} color="#dc2626" />
            <View className="flex-1">
              <View className="flex items-center gap-2 mb-1">
                <Text className="font-semibold">{order.address?.receiver_name}</Text>
                <Text className="text-gray-600">{order.address?.phone}</Text>
              </View>
              <Text className="text-sm text-gray-600">
                {order.address?.province} {order.address?.city} {order.address?.district} {order.address?.detail_address}
              </Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 商品列表 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <Text className="font-semibold mb-3">商品明细</Text>
          {order.items?.map((item, index) => (
            <View
              key={item.id}
              className={`flex items-center justify-between py-3 ${index > 0 ? 'border-t border-gray-100' : ''}`}
            >
              <View className="flex-1">
                <Text className="font-medium">{item.product_name}</Text>
                <Text className="text-sm text-gray-500">数量：{item.quantity}</Text>
              </View>
              <Text className="font-semibold">¥{(parseFloat(item.price) * item.quantity).toFixed(2)}</Text>
            </View>
          ))}

          <View className="flex items-center justify-between pt-3 mt-3 border-t border-gray-200">
            <Text className="text-gray-600">合计</Text>
            <Text className="text-xl font-bold text-red-600">¥{order.total_amount}</Text>
          </View>
        </CardContent>
      </Card>

      {/* 支付截图 */}
      {order.payment_screenshots && order.payment_screenshots.length > 0 && (
        <Card className="mb-4">
          <CardContent className="p-4">
            <Text className="font-semibold mb-3">支付截图</Text>
            <View className="grid grid-cols-3 gap-2">
              {order.payment_screenshots.map((url, index) => (
                <View key={index} className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                  <Image
                    src={url}
                    className="w-full h-full"
                    mode="aspectFill"
                  />
                </View>
              ))}
            </View>
          </CardContent>
        </Card>
      )}

      {/* 订单信息 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <Text className="font-semibold mb-3">订单信息</Text>
          <View className="space-y-2">
            <View className="flex justify-between">
              <Text className="text-sm text-gray-500">创建时间</Text>
              <Text className="text-sm">{formatDate(order.created_at)}</Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 操作按钮 */}
      {order.status === 'pending' && (
        <View
          style={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: '#fff',
            borderTop: '1px solid #e5e7eb',
            padding: '12px 16px',
            zIndex: 50
          }}
        >
          <Button className="w-full" onClick={goToPayment}>
            立即支付
          </Button>
        </View>
      )}
    </View>
  )
}
