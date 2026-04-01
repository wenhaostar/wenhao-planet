import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Check } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Network } from '@/network'

interface Order {
  id: string
  order_no: string
  total_amount: string
}

export default function Success() {
  const [order, setOrder] = useState<Order | null>(null)

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params
    if (params?.id) {
      loadOrder(params.id)
    }
  }, [])

  const loadOrder = async (orderId: string) => {
    try {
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
    }
  }

  const goToOrders = () => {
    Taro.switchTab({ url: '/pages/orders/orders' })
  }

  const goToHome = () => {
    Taro.switchTab({ url: '/pages/index/index' })
  }

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      <Card>
        <CardContent className="p-8">
          <View className="flex flex-col items-center">
            <View className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mb-4">
              <Check size={48} color="#16a34a" />
            </View>

            <Text className="block text-xl font-bold text-gray-900 mb-2">
              支付成功
            </Text>

            <Text className="block text-sm text-gray-500 mb-6">
              订单已创建，请等待商家发货
            </Text>

            {order && (
              <View className="w-full bg-gray-50 rounded-lg p-4 mb-6">
                <View className="flex justify-between mb-2">
                  <Text className="text-sm text-gray-600">订单编号</Text>
                  <Text className="text-sm font-semibold">{order.order_no}</Text>
                </View>
                <View className="flex justify-between">
                  <Text className="text-sm text-gray-600">订单金额</Text>
                  <Text className="text-sm font-bold text-red-600">¥{order.total_amount}</Text>
                </View>
              </View>
            )}

            <View className="flex gap-3 w-full">
              <Button variant="outline" className="flex-1" onClick={goToHome}>
                继续购物
              </Button>
              <Button className="flex-1" onClick={goToOrders}>
                查看订单
              </Button>
            </View>
          </View>
        </CardContent>
      </Card>
    </View>
  )
}
