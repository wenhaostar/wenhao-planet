import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { MapPin, Plus, ChevronRight, Ticket, MessageSquare, Package, Tag, Star } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { Network } from '@/network'

interface CartItem {
  productId: string
  name: string
  price: string
  image: string
  quantity: number
  selected: boolean
  category?: string
  weight?: number // 用于快递重量计算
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

interface Coupon {
  id: string
  name: string
  type: 'fixed' | 'percent'
  value: string
  min_amount: string
  valid_until: string
}

export default function Confirm() {
  const [checkoutItems, setCheckoutItems] = useState<CartItem[]>([])
  const [address, setAddress] = useState<Address | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [remark, setRemark] = useState('')
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [selectedCoupon, setSelectedCoupon] = useState<Coupon | null>(null)
  const [showCouponList, setShowCouponList] = useState(false)
  const [userPoints, setUserPoints] = useState(0)
  const [usePoints, setUsePoints] = useState(false)
  const [pointsToUse, setPointsToUse] = useState(0)

  useEffect(() => {
    const items = Taro.getStorageSync('checkoutItems') || []
    setCheckoutItems(items)
    Promise.all([
      loadDefaultAddress(),
      loadCoupons(),
      loadUserPoints()
    ]).finally(() => setLoading(false))
  }, [])

  // 页面显示时刷新地址
  Taro.useDidShow(() => {
    loadDefaultAddress()
  })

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

  const loadCoupons = async () => {
    try {
      const userId = Taro.getStorageSync('userId')
      if (!userId) return
      
      const res = await Network.request({
        url: '/api/coupons',
        method: 'GET',
        data: { user_id: userId, status: 'available' }
      })
      
      if (res.data?.data) {
        setCoupons(res.data.data)
      }
    } catch (error) {
      console.error('加载优惠券失败:', error)
    }
  }

  const loadUserPoints = async () => {
    try {
      const userId = Taro.getStorageSync('userId')
      if (!userId) return
      
      const res = await Network.request({
        url: '/api/points',
        method: 'GET',
        data: { user_id: userId }
      })
      
      if (res.data?.data) {
        setUserPoints(res.data.data.points || 0)
      }
    } catch (error) {
      console.error('加载积分失败:', error)
    }
  }

  const getSubtotal = () => {
    const total = checkoutItems.reduce((sum, item) => {
      return sum + parseFloat(item.price) * item.quantity
    }, 0)
    return total
  }

  const getDiscount = () => {
    if (!selectedCoupon) return 0
    const subtotal = getSubtotal()
    if (selectedCoupon.type === 'fixed') {
      return parseFloat(selectedCoupon.value)
    } else {
      return subtotal * parseFloat(selectedCoupon.value) / 100
    }
  }

  const getPointsDiscount = () => {
    if (!usePoints || pointsToUse <= 0) return 0
    // 积分抵扣不能超过应付金额
    const maxDiscount = Math.max(0, getSubtotal() - getDiscount() + getShippingFee())
    return Math.min(pointsToUse, maxDiscount, userPoints)
  }

  const getShippingFee = () => {
    // 计算各分类的商品金额
    let foodAmount = 0 // 零食饮品
    let fruitAmount = 0 // 水果
    let breakfastAmount = 0 // 早餐
    let expressWeight = 0 // 代收发快递重量（斤）
    let takeoutAmount = 0 // 外卖代取
    
    checkoutItems.forEach(item => {
      const itemTotal = parseFloat(item.price) * item.quantity
      const category = item.category || ''
      
      if (category === '零食饮品') {
        foodAmount += itemTotal
      } else if (category === '水果') {
        fruitAmount += itemTotal
      } else if (category === '早餐') {
        breakfastAmount += itemTotal
      } else if (category === '代收发快递') {
        // 快递重量计算：每个商品重量 * 数量
        expressWeight += (item.weight || 1) * item.quantity
      } else if (category === '外卖代取') {
        takeoutAmount += itemTotal
      }
    })
    
    let shippingFee = 0
    
    // 零食饮品：满20元免运费，否则3元
    if (foodAmount > 0 && foodAmount < 20) {
      shippingFee += 3
    }
    
    // 水果：满20元免运费，否则5元
    if (fruitAmount > 0 && fruitAmount < 20) {
      shippingFee += 5
    }
    
    // 早餐：满20元免运费，否则2元
    if (breakfastAmount > 0 && breakfastAmount < 20) {
      shippingFee += 2
    }
    
    // 代收发快递：五斤以下1元，五斤以上3元，大件5元
    if (expressWeight > 0) {
      if (expressWeight <= 5) {
        shippingFee += 1
      } else if (expressWeight <= 10) {
        shippingFee += 3
      } else {
        shippingFee += 5
      }
    }
    
    // 外卖代取：固定运费3元
    if (takeoutAmount > 0) {
      shippingFee += 3
    }
    
    return shippingFee
  }

  const getTotalPrice = () => {
    return Math.max(0, getSubtotal() - getDiscount() - getPointsDiscount() + getShippingFee()).toFixed(2)
  }

  const selectAddress = () => {
    Taro.navigateTo({ url: '/pages/address/address?select=true' })
  }

  const selectCoupon = () => {
    if (coupons.length === 0) {
      Taro.showToast({ title: '暂无可用优惠券', icon: 'none' })
      return
    }
    setShowCouponList(!showCouponList)
  }

  const applyCoupon = (coupon: Coupon) => {
    const subtotal = getSubtotal()
    if (subtotal < parseFloat(coupon.min_amount)) {
      Taro.showToast({ title: `满${coupon.min_amount}元可用`, icon: 'none' })
      return
    }
    setSelectedCoupon(coupon)
    setShowCouponList(false)
    Taro.showToast({ title: '优惠券已使用', icon: 'success' })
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
      setSubmitting(true)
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
          total_amount: getTotalPrice(),
          coupon_id: selectedCoupon?.id,
          points_used: usePoints ? getPointsDiscount() : 0,
          remark: remark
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
      setSubmitting(false)
    }
  }

  // 渲染骨架屏
  const renderSkeleton = () => (
    <View className="min-h-screen bg-gray-50">
      <View className="p-4">
        <Card className="mb-4">
          <CardContent className="p-4">
            <Skeleton className="h-16 w-full" />
          </CardContent>
        </Card>
        <Card className="mb-4">
          <CardContent className="p-4">
            <Skeleton className="h-4 w-24 mb-3" />
            <Skeleton className="h-20 w-full mb-2" />
            <Skeleton className="h-20 w-full" />
          </CardContent>
        </Card>
        <Card className="mb-4">
          <CardContent className="p-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full mt-2" />
            <Skeleton className="h-4 w-32 mt-2" />
          </CardContent>
        </Card>
      </View>
    </View>
  )

  if (loading) {
    return renderSkeleton()
  }

  return (
    <View className="min-h-screen bg-gray-50 pb-32">
      {/* 收货地址 */}
      <Card className="m-4">
        <CardContent className="p-4">
          {address ? (
            <View onClick={selectAddress}>
              <View className="flex items-start gap-3">
                <View className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <MapPin size={20} color="#dc2626" />
                </View>
                <View className="flex-1">
                  <View className="flex items-center gap-2 mb-1">
                    <Text className="font-semibold">{address.receiver_name}</Text>
                    <Text className="text-gray-600">{address.phone}</Text>
                    {address.is_default && (
                      <Badge variant="outline" className="text-xs">默认</Badge>
                    )}
                  </View>
                  <Text className="text-sm text-gray-600">
                    {address.province} {address.city} {address.district} {address.detail_address}
                  </Text>
                </View>
                <ChevronRight size={20} color="#9ca3af" />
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
      <Card className="mx-4 mb-4">
        <CardContent className="p-4">
          <View className="flex items-center justify-between mb-3">
            <Text className="font-semibold">商品清单</Text>
            <Text className="text-sm text-gray-500">共{checkoutItems.length}件</Text>
          </View>
          {checkoutItems.map((item, index) => (
            <View 
              key={index} 
              className={`flex gap-3 ${index > 0 ? 'mt-3 pt-3 border-t border-gray-100' : ''}`}
            >
              <View className="w-16 h-16 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                {item.image ? (
                  <Image src={item.image} className="w-full h-full" mode="aspectFill" />
                ) : (
                  <View className="w-full h-full flex items-center justify-center">
                    <Package size={24} color="#d1d5db" />
                  </View>
                )}
              </View>
              <View className="flex-1">
                <Text className="text-sm text-gray-900 line-clamp-2">{item.name}</Text>
                <View className="flex justify-between items-center mt-2">
                  <Text className="text-red-600 font-semibold">¥{item.price}</Text>
                  <Text className="text-gray-500 text-sm">x{item.quantity}</Text>
                </View>
              </View>
            </View>
          ))}
        </CardContent>
      </Card>

      {/* 优惠券 */}
      <Card className="mx-4 mb-4">
        <CardContent className="p-4">
          <View 
            className="flex items-center justify-between"
            onClick={selectCoupon}
          >
            <View className="flex items-center gap-2">
              <Ticket size={20} color="#dc2626" />
              <Text>优惠券</Text>
            </View>
            <View className="flex items-center gap-1">
              {selectedCoupon ? (
                <Text className="text-red-600">-¥{getDiscount().toFixed(2)}</Text>
              ) : coupons.length > 0 ? (
                <Text className="text-red-600">{coupons.length}张可用</Text>
              ) : (
                <Text className="text-gray-400">暂无可用</Text>
              )}
              <ChevronRight size={16} color="#9ca3af" />
            </View>
          </View>

          {/* 优惠券列表 */}
          {showCouponList && coupons.length > 0 && (
            <View className="mt-3 pt-3 border-t border-gray-100 space-y-2">
              {coupons.map((coupon) => {
                const isAvailable = getSubtotal() >= parseFloat(coupon.min_amount)
                return (
                  <View
                    key={coupon.id}
                    className={`p-3 rounded-lg border ${
                      selectedCoupon?.id === coupon.id 
                        ? 'border-red-600 bg-red-50' 
                        : isAvailable 
                          ? 'border-gray-200' 
                          : 'border-gray-100 bg-gray-50'
                    }`}
                    onClick={() => isAvailable && applyCoupon(coupon)}
                  >
                    <View className="flex items-center justify-between">
                      <View className="flex items-center gap-2">
                        <Tag size={16} color={isAvailable ? "#dc2626" : "#9ca3af"} />
                        <View>
                          <Text className={`text-sm ${isAvailable ? 'text-gray-800' : 'text-gray-400'}`}>
                            {coupon.name}
                          </Text>
                          <Text className="text-xs text-gray-500">
                            满{coupon.min_amount}元可用
                          </Text>
                        </View>
                      </View>
                      <Text className={`font-bold ${isAvailable ? 'text-red-600' : 'text-gray-400'}`}>
                        ¥{coupon.value}
                      </Text>
                    </View>
                  </View>
                )
              })}
            </View>
          )}
        </CardContent>
      </Card>

      {/* 订单备注 */}
      <Card className="mx-4 mb-4">
        <CardContent className="p-4">
          <View className="flex items-start gap-3">
            <MessageSquare size={20} color="#6b7280" className="mt-1" />
            <View className="flex-1">
              <Text className="text-sm text-gray-600 mb-2">订单备注</Text>
              <View className="bg-gray-50 rounded-lg p-3">
                <Textarea
                  style={{ width: '100%', minHeight: '60px', backgroundColor: 'transparent' }}
                  placeholder="选填，如有特殊要求请备注..."
                  maxlength={200}
                  value={remark}
                  onInput={(e) => setRemark(e.detail.value)}
                />
              </View>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 积分抵扣 */}
      {userPoints > 0 && (
        <Card className="mx-4 mb-4">
          <CardContent className="p-4">
            <View className="flex items-center justify-between">
              <View className="flex items-center gap-2">
                <Star size={20} color="#f59e0b" />
                <View>
                  <Text>积分抵扣</Text>
                  <Text className="text-xs text-gray-500">可用积分 {userPoints}（1积分=1元）</Text>
                </View>
              </View>
              <View className="flex items-center gap-3">
                {usePoints && (
                  <View className="flex items-center gap-2">
                    <View 
                      className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center"
                      onClick={() => setPointsToUse(Math.max(1, pointsToUse - 1))}
                    >
                      <Text className="text-gray-600">-</Text>
                    </View>
                    <Text className="font-semibold w-8 text-center">{pointsToUse}</Text>
                    <View 
                      className="w-6 h-6 rounded-full bg-red-600 flex items-center justify-center"
                      onClick={() => {
                        const maxPoints = Math.min(userPoints, Math.floor(getSubtotal() - getDiscount() + getShippingFee()))
                        setPointsToUse(Math.min(pointsToUse + 1, maxPoints))
                      }}
                    >
                      <Text className="text-white">+</Text>
                    </View>
                  </View>
                )}
                <View 
                  className={`w-10 h-6 rounded-full flex items-center px-1 ${usePoints ? 'bg-red-600' : 'bg-gray-200'}`}
                  onClick={() => {
                    if (!usePoints) {
                      const maxPoints = Math.min(userPoints, Math.floor(getSubtotal() - getDiscount() + getShippingFee()))
                      setPointsToUse(Math.min(maxPoints, userPoints))
                    }
                    setUsePoints(!usePoints)
                  }}
                >
                  <View className={`w-4 h-4 rounded-full bg-white transition-transform ${usePoints ? 'translate-x-4' : ''}`} />
                </View>
              </View>
            </View>
          </CardContent>
        </Card>
      )}

      {/* 价格明细 */}
      <Card className="mx-4 mb-4">
        <CardContent className="p-4">
          <Text className="font-semibold mb-3">价格明细</Text>
          <View className="space-y-2">
            <View className="flex justify-between">
              <Text className="text-sm text-gray-600">商品金额</Text>
              <Text className="text-sm">¥{getSubtotal().toFixed(2)}</Text>
            </View>
            <View className="flex justify-between items-start">
              <Text className="text-sm text-gray-600">运费</Text>
              <View className="text-right">
                {getShippingFee() === 0 ? (
                  <Text className="text-sm text-green-600">免运费</Text>
                ) : (
                  <Text className="text-sm">¥{getShippingFee().toFixed(2)}</Text>
                )}
                <Text className="text-xs text-gray-400 block mt-1">
                  零食/水果/早餐满20元免运费
                </Text>
              </View>
            </View>
            {selectedCoupon && (
              <View className="flex justify-between">
                <Text className="text-sm text-gray-600">优惠券</Text>
                <Text className="text-sm text-red-600">-¥{getDiscount().toFixed(2)}</Text>
              </View>
            )}
            {usePoints && getPointsDiscount() > 0 && (
              <View className="flex justify-between">
                <Text className="text-sm text-gray-600">积分抵扣</Text>
                <Text className="text-sm text-red-600">-¥{getPointsDiscount().toFixed(2)}</Text>
              </View>
            )}
          </View>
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
          paddingBottom: '24px',
          zIndex: 50
        }}
      >
        <View className="flex items-center justify-between">
          <View>
            <View className="flex items-baseline gap-1">
              <Text className="text-sm text-gray-600">合计:</Text>
              <Text className="text-2xl font-bold text-red-600">¥{getTotalPrice()}</Text>
            </View>
            {selectedCoupon && (
              <Text className="text-xs text-gray-500">已优惠¥{getDiscount().toFixed(2)}</Text>
            )}
          </View>
          <Button 
            className="px-8" 
            onClick={submitOrder} 
            disabled={submitting || !address}
          >
            {submitting ? '提交中...' : '提交订单'}
          </Button>
        </View>
      </View>
    </View>
  )
}
