import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { ShoppingCart, Minus, Plus, Trash2, Package } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'

interface CartItem {
  productId: string
  name: string
  price: string
  image: string
  quantity: number
  selected: boolean
}

export default function Cart() {
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [selectAll, setSelectAll] = useState(false)
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    loadCart()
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

  const toggleSelect = (index: number) => {
    const items = [...cartItems]
    items[index].selected = !items[index].selected
    updateCart(items)
  }

  const toggleSelectAll = () => {
    const items = cartItems.map(item => ({ ...item, selected: !selectAll }))
    updateCart(items)
    setSelectAll(!selectAll)
  }

  const updateQuantity = (index: number, delta: number) => {
    const items = [...cartItems]
    const newQuantity = items[index].quantity + delta
    if (newQuantity < 1) {
      Taro.showModal({
        title: '提示',
        content: '是否删除该商品？',
        success: (res) => {
          if (res.confirm) {
            items.splice(index, 1)
            updateCart(items)
          }
        }
      })
    } else {
      items[index].quantity = newQuantity
      updateCart(items)
    }
  }

  const removeItem = (index: number) => {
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

    Taro.setStorageSync('checkoutItems', selectedItems)
    Taro.navigateTo({ url: '/pages/confirm/confirm' })
  }

  const goToDetail = (productId: string) => {
    Taro.navigateTo({ url: `/pages/detail/detail?id=${productId}` })
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {cartItems.length === 0 ? (
        <View className="flex flex-col items-center justify-center py-20">
          <ShoppingCart size={64} color="#d1d5db" />
          <Text className="block text-gray-500 mt-4">购物车是空的</Text>
          <Text className="block text-sm text-gray-400 mt-2">快去挑选心仪的商品吧</Text>
          <Button
            className="mt-4"
            onClick={() => Taro.switchTab({ url: '/pages/index/index' })}
          >
            去购物
          </Button>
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
                className="text-sm text-gray-600"
                onClick={() => setIsEditing(!isEditing)}
              >
                {isEditing ? '完成' : '管理'}
              </Text>
            </View>
          </View>

          {/* 编辑模式操作按钮 */}
          {isEditing && (
            <View className="bg-white px-4 py-2 flex items-center gap-2 border-b border-gray-100">
              <Button variant="outline" size="sm" onClick={removeSelected}>
                删除选中
              </Button>
              <Button variant="outline" size="sm" onClick={clearCart}>
                清空购物车
              </Button>
            </View>
          )}

          {/* 商品列表 */}
          <View className="p-4 space-y-3">
            {cartItems.map((item, index) => (
              <Card key={item.productId} className={`${item.selected ? 'border-l-4 border-l-red-600' : ''}`}>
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
                        <Text className="text-sm text-gray-900 line-clamp-2">{item.name}</Text>
                        <View className="flex items-center justify-between">
                          <Text className="text-lg font-bold text-red-600">¥{item.price}</Text>
                          <View className="flex items-center gap-2">
                            <View
                              className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center"
                              onClick={(e) => {
                                e.stopPropagation()
                                updateQuantity(index, -1)
                              }}
                            >
                              <Minus size={16} color="#6b7280" />
                            </View>
                            <Text className="text-base font-medium w-8 text-center">{item.quantity}</Text>
                            <View
                              className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center"
                              onClick={(e) => {
                                e.stopPropagation()
                                updateQuantity(index, 1)
                              }}
                            >
                              <Plus size={16} color="#6b7280" />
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
            ))}
          </View>

          {/* 推荐商品区 */}
          <View className="px-4 pb-24">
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
