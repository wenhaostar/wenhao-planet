import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Minus, Plus, ShoppingCart } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Network } from '@/network'

interface Product {
  id: string
  name: string
  description: string
  price: string
  stock: number
  images: string[]
}

export default function Detail() {
  const [product, setProduct] = useState<Product | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params
    if (params?.id) {
      loadProduct(params.id)
    }
  }, [])

  const loadProduct = async (productId: string) => {
    try {
      setLoading(true)
      const res = await Network.request({
        url: `/api/products/${productId}`,
        method: 'GET'
      })
      console.log('商品详情响应:', res.data)
      if (res.data?.data) {
        setProduct(res.data.data)
      }
    } catch (error) {
      console.error('加载商品详情失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const updateQuantity = (delta: number) => {
    const newQuantity = quantity + delta
    if (newQuantity >= 1 && newQuantity <= (product?.stock || 99)) {
      setQuantity(newQuantity)
    }
  }

  const addToCart = () => {
    if (!product) return

    const cart = Taro.getStorageSync('cart') || []
    const existItem = cart.find((item: any) => item.productId === product.id)

    if (existItem) {
      existItem.quantity += quantity
    } else {
      cart.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        image: product.images?.[0] || '',
        quantity: quantity,
        selected: true
      })
    }

    Taro.setStorageSync('cart', cart)
    Taro.showToast({ title: '已加入购物车', icon: 'success' })
  }

  const buyNow = () => {
    if (!product) return

    const checkoutItems = [{
      productId: product.id,
      name: product.name,
      price: product.price,
      image: product.images?.[0] || '',
      quantity: quantity,
      selected: true
    }]

    Taro.setStorageSync('checkoutItems', checkoutItems)
    Taro.navigateTo({ url: '/pages/confirm/confirm' })
  }

  if (loading) {
    return (
      <View className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Text className="text-gray-500">加载中...</Text>
      </View>
    )
  }

  if (!product) {
    return (
      <View className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Text className="text-gray-500">商品不存在</Text>
      </View>
    )
  }

  return (
    <View className="min-h-screen bg-gray-50 pb-20">
      {/* 商品图片 */}
      <View className="bg-white">
        <View className="aspect-video bg-gray-100">
          {product.images?.[0] ? (
            <Image
              src={product.images[0]}
              className="w-full h-full"
              mode="aspectFill"
            />
          ) : (
            <View className="w-full h-full flex items-center justify-center">
              <ShoppingCart size={64} color="#d1d5db" />
            </View>
          )}
        </View>
      </View>

      {/* 商品信息 */}
      <Card className="mt-2">
        <CardContent className="p-4">
          <Text className="block text-xl font-bold text-gray-900 mb-2">
            {product.name}
          </Text>
          <Text className="text-2xl font-bold text-red-600">
            ¥{product.price}
          </Text>
          <Text className="block text-sm text-gray-500 mt-2">
            库存: {product.stock}件
          </Text>
        </CardContent>
      </Card>

      {/* 商品描述 */}
      {product.description && (
        <Card className="mt-2">
          <CardContent className="p-4">
            <Text className="block text-sm font-semibold text-gray-900 mb-2">
              商品描述
            </Text>
            <Text className="block text-sm text-gray-600">
              {product.description}
            </Text>
          </CardContent>
        </Card>
      )}

      {/* 底部操作栏 */}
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
          gap: '12px',
          zIndex: 50
        }}
      >
        {/* 数量选择 */}
        <View className="flex items-center gap-2">
          <View
            className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
            onClick={() => updateQuantity(-1)}
          >
            <Minus size={16} color="#6b7280" />
          </View>
          <Text className="text-base font-medium w-8 text-center">{quantity}</Text>
          <View
            className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
            onClick={() => updateQuantity(1)}
          >
            <Plus size={16} color="#6b7280" />
          </View>
        </View>

        {/* 按钮 */}
        <View className="flex-1 flex gap-2">
          <Button variant="outline" className="flex-1" onClick={addToCart}>
            加入购物车
          </Button>
          <Button className="flex-1" onClick={buyNow}>
            立即购买
          </Button>
        </View>
      </View>
    </View>
  )
}
