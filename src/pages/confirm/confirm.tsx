import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { MapPin, Plus, ChevronRight, Ticket, MessageSquare, Package, Star, Truck, Shield, Info } from 'lucide-react-taro'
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
  weight?: number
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
  const [availableCoupons, setAvailableCoupons] = useState<Coupon[]>([])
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
    return checkoutItems.reduce((sum, item) => {
      return sum + parseFloat(item.price) * item.quantity
    }, 0)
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
    const maxDiscount = Math.max(0, getSubtotal() - getDiscount() + getShippingFee())
    return Math.min(pointsToUse, maxDiscount, userPoints)
  }

  const getShippingFee = () => {
    let foodAmount = 0
    let fruitAmount = 0
    let breakfastAmount = 0
    let expressWeight = 0
    let takeoutAmount = 0
    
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
        expressWeight += (item.weight || 1) * item.quantity
      } else if (category === '外卖代取') {
        takeoutAmount += itemTotal
      }
    })
    
    let shippingFee = 0
    
    if (foodAmount > 0 && foodAmount < 20) {
      shippingFee += 3
    }
    
    if (fruitAmount > 0 && fruitAmount < 20) {
      shippingFee += 5
    }
    
    if (breakfastAmount > 0 && breakfastAmount < 20) {
      shippingFee += 2
    }
    
    if (expressWeight > 0) {
      if (expressWeight <= 5) {
        shippingFee += 1
      } else if (expressWeight <= 10) {
        shippingFee += 3
      } else {
        shippingFee += 5
      }
    }
    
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

  useEffect(() => {
    // 计算可用优惠券
    const subtotal = getSubtotal()
    const available = coupons.filter(c => subtotal >= parseFloat(c.min_amount))
    setAvailableCoupons(available)
  }, [coupons, checkoutItems])

  const selectCoupon = () => {
    if (availableCoupons.length === 0) {
      Taro.showToast({ title: '暂无可用优惠券', icon: 'none' })
      return
    }
    setShowCouponList(!showCouponList)
  }

  const applyCoupon = (coupon: Coupon) => {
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
        const cart = Taro.getStorageSync('cart') || []
        const remainingItems = cart.filter(
          (item: CartItem) => !checkoutItems.find(ci => ci.productId === item.productId)
        )
        Taro.setStorageSync('cart', remainingItems)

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
      </View>
    </View>
  )

  const totalSaving = getDiscount() + getPointsDiscount()

  if (loading) {
    return renderSkeleton()
  }

  return (
    <View className="min-h-screen bg-gray-50 pb-32">
      {/* 顶部标题 */}
      <View className="bg-gradient-to-r from-red-600 to-red-500 px-4 py-4 sticky top-0 z-10">
        <View className="flex items-center justify-between">
          <Text className="text-lg font-bold text-white">确认订单</Text>
          <View className="flex items-center gap-2 bg-white bg-opacity-20 rounded-full px-3 py-1">
            <Package size={14} color="#fff" />
            <Text className="text-white text-sm">{checkoutItems.length}件商品</Text>
          </View>
        </View>
      </View>

      {/* 收货地址 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-0">
          {address ? (
            <View onClick={selectAddress} className="p-4">
              <View className="flex items-start gap-3">
                <View className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                  <MapPin size={24} color="#dc2626" />
                </View>
                <View className="flex-1">
                  <View className="flex items-center gap-2 mb-1">
                    <Text className="text-lg font-semibold text-gray-800">{address.receiver_name}</Text>
                    <Text className="text-gray-600">{address.phone}</Text>
                    {address.is_default && (
                      <View className="px-2 py-1 bg-red-100 rounded-full">
                        <Text className="text-xs text-red-600">默认</Text>
                      </View>
                    )}
                  </View>
                  <Text className="text-sm text-gray-600 leading-relaxed">
                    {address.province} {address.city} {address.district} {address.detail_address}
                  </Text>
                </View>
                <ChevronRight size={20} color="#9ca3af" />
              </View>
            </View>
          ) : (
            <View
              className="flex items-center justify-center py-6"
              onClick={() => Taro.navigateTo({ url: '/pages/address/address' })}
            >
              <Plus size={24} color="#dc2626" className="mr-2" />
              <Text className="text-red-600 font-medium">添加收货地址</Text>
            </View>
          )}
        </CardContent>
      </Card>

      {/* 商品清单 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View className="flex items-center justify-between mb-4">
            <View className="flex items-center gap-2">
              <Package size={18} color="#6b7280" />
              <Text className="font-semibold text-gray-800">商品清单</Text>
            </View>
            <Text className="text-sm text-gray-500">{checkoutItems.length}件</Text>
          </View>
          
          <View className="space-y-3">
            {checkoutItems.map((item, index) => (
              <View 
                key={index} 
                className={`flex gap-3 ${index > 0 ? 'pt-3 border-t border-gray-100' : ''}`}
              >
                <View className="w-16 h-16 bg-gray-100 rounded-xl overflow-hidden flex-shrink-0">
                  {item.image ? (
                    <Image src={item.image} className="w-full h-full" mode="aspectFill" />
                  ) : (
                    <View className="w-full h-full flex items-center justify-center">
                      <Package size={24} color="#d1d5db" />
                    </View>
                  )}
                </View>
                <View className="flex-1">
                  <Text className="text-sm text-gray-900 line-clamp-2 leading-relaxed">{item.name}</Text>
                  <View className="flex justify-between items-center mt-2">
                    <Text className="text-red-600 font-semibold">¥{item.price}</Text>
                    <Text className="text-gray-500 text-sm">x{item.quantity}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </CardContent>
      </Card>

      {/* 优惠券 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View 
            className="flex items-center justify-between"
            onClick={selectCoupon}
          >
            <View className="flex items-center gap-2">
              <View className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                <Ticket size={16} color="#dc2626" />
              </View>
              <Text className="font-medium text-gray-800">优惠券</Text>
            </View>
            <View className="flex items-center gap-2">
              {selectedCoupon ? (
                <View className="flex items-center gap-2">
                  <View className="px-2 py-1 bg-red-100 rounded-full">
                    <Text className="text-xs text-red-600">-¥{getDiscount().toFixed(2)}</Text>
                  </View>
                  <Text className="text-red-600 text-sm font-medium">已选</Text>
                </View>
              ) : availableCoupons.length > 0 ? (
                <Text className="text-red-600 text-sm">{availableCoupons.length}张可用</Text>
              ) : (
                <Text className="text-gray-400 text-sm">暂无可用</Text>
              )}
              <ChevronRight size={16} color="#9ca3af" />
            </View>
          </View>

          {/* 优惠券列表 */}
          {showCouponList && availableCoupons.length > 0 && (
            <View className="mt-4 pt-4 border-t border-gray-100 space-y-2">
              <View className="flex items-center justify-between mb-2">
                <Text className="text-sm font-medium text-gray-700">可用优惠券</Text>
                <Text className="text-xs text-gray-500">共{availableCoupons.length}张</Text>
              </View>
              {availableCoupons.map((coupon) => (
                <View
                  key={coupon.id}
                  className={`p-3 rounded-xl border-2 ${
                    selectedCoupon?.id === coupon.id 
                      ? 'border-red-500 bg-red-50' 
                      : 'border-gray-200 bg-white'
                  }`}
                  onClick={() => applyCoupon(coupon)}
                >
                  <View className="flex items-center justify-between">
                    <View className="flex items-center gap-3">
                      <View className="text-center">
                        <Text className="text-xl font-bold text-red-600">¥{coupon.value}</Text>
                        <Text className="text-xs text-gray-500">优惠券</Text>
                      </View>
                      <View>
                        <Text className="text-sm font-medium text-gray-800">{coupon.name}</Text>
                        <Text className="text-xs text-gray-500 mt-1">满{coupon.min_amount}元可用</Text>
                      </View>
                    </View>
                    {selectedCoupon?.id === coupon.id && (
                      <View className="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center">
                        <Text className="text-white text-xs">✓</Text>
                      </View>
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}
        </CardContent>
      </Card>

      {/* 积分抵扣 */}
      {userPoints > 0 && (
        <Card className="mx-4 mt-4">
          <CardContent className="p-4">
            <View className="flex items-center justify-between">
              <View className="flex items-center gap-3">
                <View className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center">
                  <Star size={16} color="#f59e0b" />
                </View>
                <View>
                  <Text className="font-medium text-gray-800">积分抵扣</Text>
                  <Text className="text-xs text-gray-500">可用积分 {userPoints}（1积分=1元）</Text>
                </View>
              </View>
              <View className="flex items-center gap-3">
                {usePoints && (
                  <View className="flex items-center gap-2">
                    <View 
                      className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center"
                      onClick={() => setPointsToUse(Math.max(0, pointsToUse - 10))}
                    >
                      <Text className="text-gray-600 text-sm font-medium">-</Text>
                    </View>
                    <Text className="font-semibold w-10 text-center text-sm">{pointsToUse}</Text>
                    <View 
                      className="w-7 h-7 rounded-full bg-red-600 flex items-center justify-center"
                      onClick={() => {
                        const maxPoints = Math.min(userPoints, Math.floor(getSubtotal() - getDiscount() + getShippingFee()))
                        setPointsToUse(Math.min(pointsToUse + 10, maxPoints))
                      }}
                    >
                      <Text className="text-white text-sm font-medium">+</Text>
                    </View>
                  </View>
                )}
                <View 
                  className={`w-12 h-7 rounded-full flex items-center px-1 transition-all ${
                    usePoints ? 'bg-red-600' : 'bg-gray-200'
                  }`}
                  onClick={() => {
                    if (!usePoints) {
                      const maxPoints = Math.min(userPoints, Math.floor(getSubtotal() - getDiscount() + getShippingFee()))
                      setPointsToUse(Math.min(maxPoints, userPoints))
                    }
                    setUsePoints(!usePoints)
                  }}
                >
                  <View className={`w-5 h-5 rounded-full bg-white shadow transition-all ${
                    usePoints ? 'translate-x-5' : ''
                  }`}
                  />
                </View>
              </View>
            </View>
          </CardContent>
        </Card>
      )}

      {/* 订单备注 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View className="flex items-start gap-3">
            <View className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
              <MessageSquare size={16} color="#6b7280" />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-medium text-gray-700 mb-2">订单备注</Text>
              <View className="bg-gray-50 rounded-xl p-3">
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

      {/* 价格明细 */}
      <Card className="mx-4 mt-4 mb-4">
        <CardContent className="p-4">
          <View className="flex items-center gap-2 mb-4">
            <Info size={16} color="#6b7280" />
            <Text className="font-semibold text-gray-800">价格明细</Text>
          </View>
          <View className="space-y-3">
            <View className="flex justify-between items-center">
              <Text className="text-sm text-gray-600">商品金额</Text>
              <Text className="text-sm font-medium">¥{getSubtotal().toFixed(2)}</Text>
            </View>
            
            {/* 运费说明 */}
            <View className="flex justify-between items-start">
              <View className="flex items-center gap-1">
                <Truck size={14} color="#6b7280" />
                <Text className="text-sm text-gray-600">运费</Text>
              </View>
              <View className="text-right">
                {getShippingFee() === 0 ? (
                  <View className="flex items-center gap-1">
                    <Shield size={12} color="#22c55e" />
                    <Text className="text-sm text-green-600 font-medium">免运费</Text>
                  </View>
                ) : (
                  <Text className="text-sm font-medium">¥{getShippingFee().toFixed(2)}</Text>
                )}
                <View className="mt-1">
                  <Text className="text-xs text-gray-400">
                    零食/水果/早餐满20元免运费
                  </Text>
                </View>
              </View>
            </View>
            
            {/* 优惠 */}
            {totalSaving > 0 && (
              <View className="flex justify-between items-center pt-2 border-t border-dashed border-gray-200">
                <Text className="text-sm text-gray-600">优惠</Text>
                <Text className="text-sm text-red-600 font-medium">-¥{totalSaving.toFixed(2)}</Text>
              </View>
            )}
            
            {/* 总计 */}
            <View className="flex justify-between items-center pt-3 border-t border-gray-200">
              <Text className="font-semibold text-gray-800">应付金额</Text>
              <Text className="text-2xl font-bold text-red-600">¥{getTotalPrice()}</Text>
            </View>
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
            {totalSaving > 0 && (
              <View className="flex items-center gap-1 mt-1">
                <Badge variant="destructive" className="text-xs">省¥{totalSaving.toFixed(2)}</Badge>
              </View>
            )}
          </View>
          <Button 
            className="px-8 bg-gradient-to-r from-red-600 to-red-500"
            size="lg"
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
