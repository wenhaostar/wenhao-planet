import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect, useCallback } from 'react'
import { ShoppingCart, Minus, Plus, Trash2, Package, Clock } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

// 次日达分类列表
const NEXT_DAY_CATEGORIES = ['水果', '早餐']

interface CartItem {
  productId: string
  name: string
  price: string
  image: string
  quantity: number
  selected: boolean
  stock?: number
  category?: string
  weight?: number
}

export default function Cart() {
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [selectAll, setSelectAll] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // 模拟加载延迟，显示骨架屏
    setTimeout(() => {
      loadCart()
      setLoading(false)
    }, 300)
  }, [])

  // 页面显示时重新加载
  Taro.useDidShow(() => {
    loadCart()
  })

  const loadCart = () => {
    const cart = Taro.getStorageSync('cart') || []
    setCartItems(cart)
    const allSelected = cart.length > 0 && cart.every((item: CartItem) => item.selected)
    setSelectAll(allSelected)
  }

  const updateCart = (items: CartItem[]) => {
    setCartItems(items)
    Taro.setStorageSync('cart', items)
    const allSelected = items.length > 0 && items.every(item => item.selected)
    setSelectAll(allSelected)
  }

  // 震动反馈
  const vibrate = useCallback((type: 'light' | 'medium' | 'heavy' = 'light') => {
    if (Taro.getEnv() === Taro.ENV_TYPE.WEAPP) {
      Taro.vibrateShort({ type })
    }
  }, [])

  const toggleSelect = (index: number) => {
    vibrate('light')
    const items = [...cartItems]
    items[index].selected = !items[index].selected
    updateCart(items)
  }

  const toggleSelectAll = () => {
    vibrate('light')
    const items = cartItems.map(item => ({ ...item, selected: !selectAll }))
    updateCart(items)
    setSelectAll(!selectAll)
  }

  const updateQuantity = (index: number, delta: number) => {
    const items = [...cartItems]
    const newQuantity = items[index].quantity + delta
    const maxStock = items[index].stock || 99

    if (newQuantity < 1) {
      vibrate('heavy')
      Taro.showModal({
        title: '提示',
        content: '是否删除该商品？',
        success: (res) => {
          if (res.confirm) {
            items.splice(index, 1)
            updateCart(items)
            Taro.showToast({ title: '已删除', icon: 'success' })
          }
        }
      })
    } else if (newQuantity > maxStock) {
      vibrate('medium')
      Taro.showToast({ title: `库存仅剩${maxStock}件`, icon: 'none' })
    } else {
      vibrate('light')
      items[index].quantity = newQuantity
      updateCart(items)
    }
  }

  const removeItem = (index: number) => {
    vibrate('medium')
    Taro.showModal({
      title: '提示',
      content: '是否删除该商品？',
      success: (res) => {
        if (res.confirm) {
          const items = [...cartItems]
          items.splice(index, 1)
          updateCart(items)
          Taro.showToast({ title: '已删除', icon: 'success' })
        }
      }
    })
  }

  // 删除选中商品
  const removeSelected = () => {
    const selectedCount = cartItems.filter(item => item.selected).length
    if (selectedCount === 0) {
      Taro.showToast({ title: '请选择要删除的商品', icon: 'none' })
      return
    }

    vibrate('medium')
    Taro.showModal({
      title: '提示',
      content: `确定删除选中的 ${selectedCount} 件商品吗？`,
      success: (res) => {
        if (res.confirm) {
          const items = cartItems.filter(item => !item.selected)
          updateCart(items)
          Taro.showToast({ title: '已删除', icon: 'success' })
          setIsEditing(false)
        }
      }
    })
  }

  // 清空购物车
  const clearCart = () => {
    if (cartItems.length === 0) {
      Taro.showToast({ title: '购物车已经是空的', icon: 'none' })
      return
    }

    vibrate('heavy')
    Taro.showModal({
      title: '提示',
      content: '确定清空购物车吗？',
      success: (res) => {
        if (res.confirm) {
          updateCart([])
          Taro.showToast({ title: '已清空', icon: 'success' })
          setIsEditing(false)
        }
      }
    })
  }

  const getTotalPrice = () => {
    const selectedItems = cartItems.filter(item => item.selected)
    const total = selectedItems.reduce((sum, item) => {
      return sum + parseFloat(item.price) * item.quantity
    }, 0)
    return total.toFixed(2)
  }

  const getSelectedCount = () => {
    return cartItems.filter(item => item.selected).reduce((sum, item) => sum + item.quantity, 0)
  }

  const goToCheckout = () => {
    const selectedItems = cartItems.filter(item => item.selected)
    if (selectedItems.length === 0) {
      Taro.showToast({ title: '请选择商品', icon: 'none' })
      return
    }

    vibrate('medium')
    Taro.setStorageSync('checkoutItems', selectedItems)
    Taro.navigateTo({ url: '/pages/confirm/confirm' })
  }

  const goToDetail = (productId: string) => {
    Taro.navigateTo({ url: `/pages/detail/detail?id=${productId}` })
  }

  // 渲染骨架屏
  const renderSkeleton = () => (
    <View className="min-h-screen bg-gray-50">
      <View className="bg-white px-4 py-3 border-b border-gray-100">
        <Skeleton className="h-5 w-32" />
      </View>
      <View className="p-4 space-y-3">
        {[1, 2, 3].map(i => (
          <Card key={i}>
            <CardContent className="p-4">
              <View className="flex gap-3">
                <Skeleton className="w-5 h-5 rounded" />
                <Skeleton className="w-20 h-20 rounded" />
                <View className="flex-1">
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-24" />
                </View>
              </View>
            </CardContent>
          </Card>
        ))}
      </View>
    </View>
  )

  return (
    <View className="min-h-screen bg-gray-50">
      {loading ? renderSkeleton() : cartItems.length === 0 ? (
        // 空状态
        <View className="flex flex-col items-center justify-center py-20">
          <View className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center mb-4">
            <ShoppingCart size={48} color="#d1d5db" />
          </View>
          <Text className="text-lg font-medium text-gray-800">购物车是空的</Text>
          <Text className="text-sm text-gray-500 mt-2">快去挑选心仪的商品吧</Text>
          <Button
            className="mt-6"
            onClick={() => Taro.switchTab({ url: '/pages/index/index' })}
          >
            去购物
          </Button>
          <View className="flex gap-4 mt-4">
            <Text 
              className="text-sm text-gray-500"
              onClick={() => Taro.navigateTo({ url: '/pages/orders/orders' })}
            >
              查看订单
            </Text>
            <Text 
              className="text-sm text-gray-500"
              onClick={() => Taro.navigateTo({ url: '/pages/coupons/coupons' })}
            >
              我的优惠券
            </Text>
          </View>
        </View>
      ) : (
        <>
          {/* 顶部操作栏 */}
          <View className="bg-white px-4 py-3 flex items-center justify-between border-b border-gray-100">
            <View className="flex items-center gap-2">
              <Text className="text-sm text-gray-600">共 {cartItems.length} 种商品</Text>
              <Badge variant="outline">{cartItems.reduce((sum, item) => sum + item.quantity, 0)} 件</Badge>
            </View>
            <View className="flex items-center gap-3">
              <Text
                className="text-sm text-red-600"
                onClick={() => {
                  vibrate('light')
                  setIsEditing(!isEditing)
                }}
              >
                {isEditing ? '完成' : '管理'}
              </Text>
            </View>
          </View>

          {/* 编辑模式操作按钮 */}
          {isEditing && (
            <View className="bg-white px-4 py-2 flex items-center gap-2 border-b border-gray-100">
              <Button variant="outline" size="sm" onClick={removeSelected}>
                <Trash2 size={14} color="#dc2626" className="mr-1" />
                删除选中
              </Button>
              <Button variant="outline" size="sm" onClick={clearCart}>
                清空购物车
              </Button>
            </View>
          )}

          {/* 商品列表 */}
          <View className="p-4 space-y-3" style={{ marginBottom: '120px' }}>
            {cartItems.map((item, index) => (
              <View key={item.productId} className="relative overflow-hidden rounded-lg">
                {/* 删除按钮背景 */}
                <View 
                  className="absolute right-0 top-0 bottom-0 bg-red-600 flex items-center justify-center"
                  style={{ width: '80px' }}
                  onClick={() => removeItem(index)}
                >
                  <Trash2 size={20} color="#fff" />
                </View>
                
                {/* 商品卡片 */}
                <Card className={`${item.selected ? 'border-l-4 border-l-red-600' : ''} relative bg-white`}>
                  <CardContent className="p-4">
                    <View className="flex gap-3">
                      <Checkbox
                        checked={item.selected}
                        onCheckedChange={() => toggleSelect(index)}
                      />
                      <View
                        className="flex-1 flex gap-3"
                        onClick={() => !isEditing && goToDetail(item.productId)}
                      >
                        <View className="w-20 h-20 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                          {item.image ? (
                            <Image src={item.image} className="w-full h-full" mode="aspectFill" />
                          ) : (
                            <View className="w-full h-full flex items-center justify-center">
                              <Package size={32} color="#d1d5db" />
                            </View>
                          )}
                        </View>
                        <View className="flex-1 flex flex-col justify-between">
                          <View>
                            <Text className="text-sm text-gray-900 line-clamp-2">{item.name}</Text>
                            <View className="flex items-center gap-2 mt-1 flex-wrap">
                              {item.category && (
                                <Badge variant="outline" className="text-xs">{item.category}</Badge>
                              )}
                              {item.category && NEXT_DAY_CATEGORIES.includes(item.category) && (
                                <View className="flex items-center gap-1 px-1 py-0 bg-orange-50 rounded">
                                  <Clock size={10} color="#f97316" />
                                  <Text className="text-xs text-orange-600">次日达</Text>
                                </View>
                              )}
                              {item.stock && item.stock <= 10 && (
                                <Text className="text-xs text-orange-500">仅剩{item.stock}件</Text>
                              )}
                            </View>
                          </View>
                          <View className="flex items-center justify-between">
                            <Text className="text-lg font-bold text-red-600">¥{item.price}</Text>
                            <View className="flex items-center gap-2">
                              <View
                                className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center active:bg-gray-200"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  updateQuantity(index, -1)
                                }}
                              >
                                <Minus size={16} color="#6b7280" />
                              </View>
                              <Text className="text-base font-medium w-8 text-center">{item.quantity}</Text>
                              <View
                                className="w-7 h-7 rounded-full bg-red-600 flex items-center justify-center active:bg-red-700"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  updateQuantity(index, 1)
                                }}
                              >
                                <Plus size={16} color="#fff" />
                              </View>
                            </View>
                          </View>
                        </View>
                      </View>
                      {/* 删除按钮 */}
                      {isEditing && (
                        <View
                          className="flex items-center justify-center"
                          onClick={() => removeItem(index)}
                        >
                          <Trash2 size={20} color="#dc2626" />
                        </View>
                      )}
                    </View>
                  </CardContent>
                </Card>
              </View>
            ))}
          </View>

          {/* 推荐商品区 */}
          <View className="px-4 pb-4" style={{ marginBottom: '100px' }}>
            <Card>
              <CardContent className="p-4">
                <Text className="block text-sm font-semibold mb-3">猜你喜欢</Text>
                <View className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => Taro.switchTab({ url: '/pages/index/index' })}
                  >
                    继续购物
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => Taro.navigateTo({ url: '/pages/coupons/coupons' })}
                  >
                    我的优惠券
                  </Button>
                </View>
              </CardContent>
            </Card>
          </View>

          {/* 底部结算栏 */}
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
              zIndex: 50,
            }}
          >
            <View className="flex items-center justify-between">
              <View className="flex items-center gap-2" onClick={toggleSelectAll}>
                <Checkbox checked={selectAll} onCheckedChange={toggleSelectAll} />
                <Text className="text-sm">全选</Text>
              </View>
              
              <View className="flex items-center gap-3">
                <View className="text-right">
                  <View className="flex items-baseline gap-1">
                    <Text className="text-sm text-gray-600">合计:</Text>
                    <Text className="text-xl font-bold text-red-600">¥{getTotalPrice()}</Text>
                  </View>
                  <Text className="text-xs text-gray-500">
                    已选 {getSelectedCount()} 件
                  </Text>
                </View>
                <Button
                  onClick={goToCheckout}
                  disabled={getSelectedCount() === 0}
                >
                  结算({getSelectedCount()})
                </Button>
              </View>
            </View>
          </View>
        </>
      )}
    </View>
  )
}
