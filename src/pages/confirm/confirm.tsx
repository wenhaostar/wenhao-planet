import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { MapPin, Plus } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Network } from '@/network'

interface CartItem {
  productId: string
  name: string
  price: string
  image: string
  quantity: number
  selected: boolean
}

interface Address {
  id: string
  receiver_name: string
  phone: string
  province: string
  city: string
  district: string
  detail_address: string
  is_default: boolean
}

export default function Confirm() {
  const [checkoutItems, setCheckoutItems] = useState<CartItem[]>([])
  const [address, setAddress] = useState<Address | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const items = Taro.getStorageSync('checkoutItems') || []
    setCheckoutItems(items)
    loadDefaultAddress()
  }, [])

  const loadDefaultAddress = async () => {
    try {
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      const res = await Network.request({
        url: '/api/addresses',
        method: 'GET',
        data: { user_id: userId }
      })
      console.log('地址列表响应:', res.data)
      if (res.data?.data) {
        const defaultAddr = res.data.data.find((a: Address) => a.is_default) || res.data.data[0]
        if (defaultAddr) {
          setAddress(defaultAddr)
        }
      }
    } catch (error) {
      console.error('加载地址失败:', error)
    }
  }

  const getTotalPrice = () => {
    const total = checkoutItems.reduce((sum, item) => {
      return sum + parseFloat(item.price) * item.quantity
    }, 0)
    return total.toFixed(2)
  }

  const selectAddress = () => {
    Taro.navigateTo({ url: '/pages/address/address?select=true' })
  }

  const submitOrder = async () => {
    if (!address) {
      Taro.showToast({ title: '请选择收货地址', icon: 'none' })
      return
    }

    if (checkoutItems.length === 0) {
      Taro.showToast({ title: '购物车为空', icon: 'none' })
      return
    }

    try {
      setLoading(true)
      const userId = Taro.getStorageSync('userId') || 'anonymous'

      const res = await Network.request({
        url: '/api/orders',
        method: 'POST',
        data: {
          user_id: userId,
          address_id: address.id,
          items: checkoutItems.map(item => ({
            product_id: item.productId,
            product_name: item.name,
            quantity: item.quantity,
            price: item.price
          })),
          total_amount: getTotalPrice()
        }
      })

      console.log('创建订单响应:', res.data)

      if (res.data?.data?.order_id) {
        // 清空购物车中已结算的商品
        const cart = Taro.getStorageSync('cart') || []
        const remainingItems = cart.filter(
          (item: CartItem) => !checkoutItems.find(ci => ci.productId === item.productId)
        )
        Taro.setStorageSync('cart', remainingItems)

        // 跳转到支付页
        Taro.redirectTo({
          url: `/pages/payment/payment?id=${res.data.data.order_id}`
        })
      }
    } catch (error) {
      console.error('创建订单失败:', error)
      Taro.showToast({ title: '创建订单失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className="min-h-screen bg-gray-50 pb-24">
      {/* 收货地址 */}
      <Card className="m-4">
        <CardContent className="p-4">
          {address ? (
            <View onClick={selectAddress}>
              <View className="flex items-start gap-2">
                <MapPin size={20} color="#dc2626" className="flex-shrink-0 mt-1" />
                <View className="flex-1">
                  <View className="flex items-center gap-2 mb-1">
                    <Text className="font-semibold">{address.receiver_name}</Text>
                    <Text className="text-gray-600">{address.phone}</Text>
                  </View>
                  <Text className="text-sm text-gray-600">
                    {address.province} {address.city} {address.district} {address.detail_address}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View
              className="flex items-center justify-center py-4"
              onClick={() => Taro.navigateTo({ url: '/pages/address/address' })}
            >
              <Plus size={20} color="#dc2626" className="mr-2" />
              <Text className="text-red-600">添加收货地址</Text>
            </View>
          )}
        </CardContent>
      </Card>

      {/* 商品清单 */}
      <Card className="mx-4">
        <CardContent className="p-4">
          <Text className="block text-sm font-semibold text-gray-900 mb-3">
            商品清单
          </Text>
          {checkoutItems.map((item, index) => (
            <View key={index} className="flex gap-3 mb-3 last:mb-0">
              <View className="w-16 h-16 bg-gray-100 rounded overflow-hidden">
                {item.image ? (
                  <Image src={item.image} className="w-full h-full" mode="aspectFill" />
                ) : (
                  <View className="w-full h-full flex items-center justify-center">
                    <MapPin size={24} color="#d1d5db" />
                  </View>
                )}
              </View>
              <View className="flex-1">
                <Text className="text-sm text-gray-900 line-clamp-2">{item.name}</Text>
                <View className="flex justify-between mt-1">
                  <Text className="text-red-600 font-semibold">¥{item.price}</Text>
                  <Text className="text-gray-500 text-sm">x{item.quantity}</Text>
                </View>
              </View>
            </View>
          ))}
        </CardContent>
      </Card>

      {/* 底部提交栏 */}
      <View
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: '#fff',
          borderTop: '1px solid #e5e7eb',
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 50
        }}
      >
        <View>
          <Text className="text-sm text-gray-600">合计</Text>
          <Text className="text-xl font-bold text-red-600">¥{getTotalPrice()}</Text>
        </View>
        <Button onClick={submitOrder} disabled={loading}>
          {loading ? '提交中...' : '提交订单'}
        </Button>
      </View>
    </View>
  )
}
