import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { MapPin, Clock, X, Phone, ChevronRight, Package, Truck, CircleCheck, CircleAlert } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Network } from '@/network'

interface OrderItem {
  id: string
  product_id: string
  product_name: string
  quantity: number
  price: string
  product_image?: string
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
  paid_at?: string
  shipped_at?: string
  completed_at?: string
  address: Address
  items: OrderItem[]
  logistics?: {
    company: string
    tracking_no: string
    status: string
    updated_at: string
  }
}

const statusSteps = [
  { key: 'pending', label: '待支付', icon: Clock },
  { key: 'paid_confirm', label: '待确认', icon: CircleAlert },
  { key: 'paid', label: '已支付', icon: CircleCheck },
  { key: 'shipped', label: '已发货', icon: Truck },
  { key: 'completed', label: '已完成', icon: Package },
]

const statusMap: Record<string, { label: string; color: string; desc: string }> = {
  pending: { label: '待支付', color: '#f59e0b', desc: '请尽快完成支付' },
  paid_confirm: { label: '待确认', color: '#8b5cf6', desc: '支付凭证已提交，等待商家确认' },
  paid: { label: '已支付', color: '#22c55e', desc: '商家已确认，等待发货' },
  shipped: { label: '已发货', color: '#3b82f6', desc: '商品正在配送中' },
  completed: { label: '已完成', color: '#22c55e', desc: '订单已完成' },
  cancelled: { label: '已取消', color: '#ef4444', desc: '订单已取消' },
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

  // 页面显示时刷新
  Taro.useDidShow(() => {
    const params = Taro.getCurrentInstance().router?.params
    if (params?.id) {
      loadOrder(params.id)
    }
  })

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

  const getCurrentStepIndex = () => {
    const statusOrder = ['pending', 'paid', 'shipped', 'completed']
    const index = statusOrder.indexOf(order?.status || '')
    return order?.status === 'cancelled' ? -1 : index
  }

  const goToPayment = () => {
    Taro.navigateTo({
      url: `/pages/payment/payment?id=${order?.id}`
    })
  }

  const copyOrderNo = () => {
    Taro.setClipboardData({
      data: order?.order_no || ''
    })
    Taro.showToast({ title: '已复制订单号', icon: 'success' })
  }

  const previewImage = (urls: string[], current: string) => {
    Taro.previewImage({
      urls,
      current
    })
  }

  const makePhoneCall = (phone: string) => {
    Taro.makePhoneCall({ phoneNumber: phone })
  }

  // 渲染骨架屏
  const renderSkeleton = () => (
    <View className="min-h-screen bg-gray-50 p-4">
      <Card className="mb-4">
        <CardContent className="p-4">
          <Skeleton className="h-6 w-32 mb-3" />
          <Skeleton className="h-4 w-full" />
        </CardContent>
      </Card>
      <Card className="mb-4">
        <CardContent className="p-4">
          <Skeleton className="h-6 w-24 mb-3" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-32" />
        </CardContent>
      </Card>
      <Card className="mb-4">
        <CardContent className="p-4">
          <Skeleton className="h-6 w-24 mb-3" />
          <Skeleton className="h-20 w-full mb-2" />
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    </View>
  )

  if (loading) {
    return renderSkeleton()
  }

  if (!order) {
    return (
      <View className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
        <CircleAlert size={64} color="#d1d5db" />
        <Text className="text-gray-500 mt-4">订单不存在</Text>
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => Taro.switchTab({ url: '/pages/index/index' })}
        >
          返回首页
        </Button>
      </View>
    )
  }

  const currentStep = getCurrentStepIndex()
  const statusConfig = statusMap[order.status] || { label: order.status, color: '#6b7280', desc: '' }

  return (
    <View className="min-h-screen bg-gray-50 p-4 pb-24">
      {/* 订单状态进度条 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          {order.status === 'cancelled' ? (
            <View className="flex items-center gap-3">
              <View className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                <X size={24} color="#ef4444" />
              </View>
              <View className="flex-1">
                <Text className="text-lg font-semibold text-red-600">订单已取消</Text>
                <Text className="text-sm text-gray-500 mt-1">
                  订单已超时取消，如需购买请重新下单
                </Text>
              </View>
            </View>
          ) : (
            <View>
              {/* 进度条 */}
              <View className="flex items-center justify-between mb-4">
                {statusSteps.map((step, index) => {
                  const StepIcon = step.icon
                  const isCompleted = index <= currentStep
                  const isCurrent = index === currentStep
                  return (
                    <View key={step.key} className="flex flex-col items-center">
                      <View
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          isCompleted ? 'bg-green-500' : 'bg-gray-200'
                        }`}
                      >
                        <StepIcon size={16} color={isCompleted ? '#fff' : '#9ca3af'} />
                      </View>
                      <Text className={`text-xs mt-1 ${isCurrent ? 'text-green-600 font-medium' : 'text-gray-500'}`}>
                        {step.label}
                      </Text>
                    </View>
                  )
                })}
              </View>
              
              {/* 进度线 */}
              <View className="relative h-1 bg-gray-200 rounded-full mb-3">
                <View
                  className="absolute left-0 top-0 h-full bg-green-500 rounded-full transition-all"
                  style={{ width: `${currentStep >= 0 ? (currentStep / (statusSteps.length - 1)) * 100 : 0}%` }}
                />
              </View>

              <Text className="text-sm text-gray-600">{statusConfig.desc}</Text>
            </View>
          )}
        </CardContent>
      </Card>

      {/* 收货地址 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <View className="flex items-start gap-3">
            <View className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
              <MapPin size={20} color="#dc2626" />
            </View>
            <View className="flex-1">
              <View className="flex items-center gap-2 mb-1">
                <Text className="font-semibold">{order.address?.receiver_name}</Text>
                <Text className="text-gray-600">{order.address?.phone}</Text>
              </View>
              <Text className="text-sm text-gray-600">
                {order.address?.province} {order.address?.city} {order.address?.district} {order.address?.detail_address}
              </Text>
            </View>
            <View
              className="p-2 bg-gray-100 rounded-full"
              onClick={() => order.address?.phone && makePhoneCall(order.address.phone)}
            >
              <Phone size={18} color="#6b7280" />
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
              className={`flex gap-3 py-3 ${index > 0 ? 'border-t border-gray-100' : ''}`}
            >
              {item.product_image ? (
                <Image
                  src={item.product_image}
                  className="w-16 h-16 rounded-lg"
                  mode="aspectFill"
                />
              ) : (
                <View className="w-16 h-16 rounded-lg bg-gray-100 flex items-center justify-center">
                  <Package size={24} color="#d1d5db" />
                </View>
              )}
              <View className="flex-1">
                <Text className="font-medium">{item.product_name}</Text>
                <View className="flex items-center justify-between mt-2">
                  <Text className="text-sm text-gray-500">数量：{item.quantity}</Text>
                  <Text className="font-semibold">¥{(parseFloat(item.price) * item.quantity).toFixed(2)}</Text>
                </View>
              </View>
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
                <View
                  key={index}
                  className="aspect-square bg-gray-100 rounded-lg overflow-hidden"
                  onClick={() => previewImage(order.payment_screenshots || [], url)}
                >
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

      {/* 物流信息 */}
      {order.logistics && (
        <Card className="mb-4">
          <CardContent className="p-4">
            <View className="flex items-center justify-between mb-3">
              <Text className="font-semibold">物流信息</Text>
              <ChevronRight size={16} color="#9ca3af" />
            </View>
            <View className="flex items-center gap-2">
              <Truck size={20} color="#3b82f6" />
              <View className="flex-1">
                <Text className="text-sm">{order.logistics.company} {order.logistics.tracking_no}</Text>
                <Text className="text-xs text-gray-500 mt-1">{order.logistics.status}</Text>
              </View>
            </View>
          </CardContent>
        </Card>
      )}

      {/* 订单信息 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <Text className="font-semibold mb-3">订单信息</Text>
          <View className="space-y-2">
            <View className="flex items-center justify-between">
              <Text className="text-sm text-gray-500">订单编号</Text>
              <View className="flex items-center gap-2">
                <Text className="text-sm">{order.order_no}</Text>
                <Text className="text-xs text-red-600" onClick={copyOrderNo}>复制</Text>
              </View>
            </View>
            <View className="flex justify-between">
              <Text className="text-sm text-gray-500">创建时间</Text>
              <Text className="text-sm">{formatDate(order.created_at)}</Text>
            </View>
            {order.paid_at && (
              <View className="flex justify-between">
                <Text className="text-sm text-gray-500">支付时间</Text>
                <Text className="text-sm">{formatDate(order.paid_at)}</Text>
              </View>
            )}
            {order.shipped_at && (
              <View className="flex justify-between">
                <Text className="text-sm text-gray-500">发货时间</Text>
                <Text className="text-sm">{formatDate(order.shipped_at)}</Text>
              </View>
            )}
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
          <View className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                Taro.showModal({
                  title: '提示',
                  content: '确定要取消订单吗？',
                  success: async (res) => {
                    if (res.confirm) {
                      // TODO: 调用取消订单接口
                      Taro.showToast({ title: '订单已取消', icon: 'success' })
                      Taro.navigateBack()
                    }
                  }
                })
              }}
            >
              取消订单
            </Button>
            <Button className="flex-1" onClick={goToPayment}>
              立即支付
            </Button>
          </View>
        </View>
      )}

      {order.status === 'shipped' && (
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
          <Button
            className="w-full"
            onClick={() => {
              Taro.showModal({
                title: '确认收货',
                content: '确认已收到商品吗？',
                success: async (res) => {
                  if (res.confirm) {
                    // TODO: 调用确认收货接口
                    Taro.showToast({ title: '已确认收货', icon: 'success' })
                    loadOrder(order.id)
                  }
                }
              })
            }}
          >
            确认收货
          </Button>
        </View>
      )}
    </View>
  )
}
