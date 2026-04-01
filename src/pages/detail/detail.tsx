import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Minus, Plus, ShoppingCart, Heart, Share2, Package, Clock } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Network } from '@/network'

// 次日达分类列表
const NEXT_DAY_CATEGORIES = ['水果', '早餐']

interface Product {
  id: string
  name: string
  description: string
  price: string
  stock: number
  images: string[]
  category?: string
  weight?: number
}

export default function Detail() {
  const [product, setProduct] = useState<Product | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [isFavorite, setIsFavorite] = useState(false)
  const [favorites, setFavorites] = useState<string[]>([])

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params
    if (params?.id) {
      loadProduct(params.id)
    }
    // 加载收藏列表
    const savedFavorites = Taro.getStorageSync('favorites') || []
    setFavorites(savedFavorites)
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
        // 检查是否已收藏
        setIsFavorite(favorites.includes(res.data.data.id))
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

  const toggleFavorite = () => {
    if (!product) return
    
    let newFavorites = [...favorites]
    if (isFavorite) {
      newFavorites = newFavorites.filter(id => id !== product.id)
      Taro.showToast({ title: '已取消收藏', icon: 'success' })
    } else {
      newFavorites.push(product.id)
      Taro.showToast({ title: '已收藏', icon: 'success' })
    }
    
    setFavorites(newFavorites)
    setIsFavorite(!isFavorite)
    Taro.setStorageSync('favorites', newFavorites)
  }

  const shareProduct = () => {
    if (!product) return
    Taro.showShareMenu({
      withShareTicket: true
    })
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
        selected: true,
        stock: product.stock,
        category: product.category,
        weight: product.weight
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
      selected: true,
      category: product.category,
      weight: product.weight
    }]

    Taro.setStorageSync('checkoutItems', checkoutItems)
    Taro.navigateTo({ url: '/pages/confirm/confirm' })
  }

  // 骨架屏
  const renderSkeleton = () => (
    <View className="min-h-screen bg-gray-50">
      <View className="bg-white">
        <Skeleton className="aspect-video" />
      </View>
      <Card className="mt-2">
        <CardContent className="p-4">
          <Skeleton className="h-6 w-3/4 mb-3" />
          <Skeleton className="h-8 w-1/3 mb-2" />
          <Skeleton className="h-4 w-1/4" />
        </CardContent>
      </Card>
      <Card className="mt-2">
        <CardContent className="p-4">
          <Skeleton className="h-4 w-1/3 mb-3" />
          <Skeleton className="h-16 w-full" />
        </CardContent>
      </Card>
    </View>
  )

  if (loading) {
    return renderSkeleton()
  }

  if (!product) {
    return (
      <View className="min-h-screen bg-gray-50 flex flex-col items-center justify-center">
        <Package size={64} color="#d1d5db" />
        <Text className="block text-gray-500 mt-4">商品不存在</Text>
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => Taro.navigateBack()}
        >
          返回
        </Button>
      </View>
    )
  }

  return (
    <View className="min-h-screen bg-gray-50 pb-24">
      {/* 商品图片轮播 */}
      <View className="bg-white">
        <View className="aspect-video bg-gray-100 relative">
          {product.images?.length > 0 ? (
            <>
              <Image
                src={product.images[currentImageIndex]}
                className="w-full h-full"
                mode="aspectFill"
              />
              {/* 图片指示器 */}
              {product.images.length > 1 && (
                <View className="absolute bottom-3 left-0 right-0 flex justify-center gap-1">
                  {product.images.map((_, index) => (
                    <View
                      key={index}
                      className={`w-2 h-2 rounded-full ${
                        index === currentImageIndex ? 'bg-red-600' : 'bg-gray-300'
                      }`}
                      onClick={() => setCurrentImageIndex(index)}
                    />
                  ))}
                </View>
              )}
              {/* 左右滑动 */}
              {product.images.length > 1 && (
                <>
                  <View
                    className="absolute left-0 top-0 bottom-0 w-1/3"
                    onClick={() => setCurrentImageIndex(Math.max(0, currentImageIndex - 1))}
                  />
                  <View
                    className="absolute right-0 top-0 bottom-0 w-1/3"
                    onClick={() => setCurrentImageIndex(Math.min(product.images.length - 1, currentImageIndex + 1))}
                  />
                </>
              )}
            </>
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
          <View className="flex items-start justify-between">
            <View className="flex-1">
              <Text className="block text-xl font-bold text-gray-900 mb-2">
                {product.name}
              </Text>
              <View className="flex items-center gap-2 flex-wrap">
                {product.category && (
                  <Badge variant="outline">{product.category}</Badge>
                )}
                {product.category && NEXT_DAY_CATEGORIES.includes(product.category) && (
                  <View className="flex items-center gap-1 px-2 py-1 bg-orange-50 rounded">
                    <Clock size={14} color="#f97316" />
                    <Text className="text-sm text-orange-600">次日达</Text>
                  </View>
                )}
              </View>
            </View>
            <View className="flex gap-2">
              <View
                className="p-2 bg-gray-100 rounded-full"
                onClick={toggleFavorite}
              >
                <Heart
                  size={20}
                  color={isFavorite ? '#dc2626' : '#6b7280'}
                />
              </View>
              <View
                className="p-2 bg-gray-100 rounded-full"
                onClick={shareProduct}
              >
                <Share2 size={20} color="#6b7280" />
              </View>
            </View>
          </View>
          
          <View className="flex items-baseline gap-2 mt-3">
            <Text className="text-3xl font-bold text-red-600">
              ¥{product.price}
            </Text>
            <Text className="text-sm text-gray-400 line-through">
              ¥{(parseFloat(product.price) * 1.2).toFixed(0)}
            </Text>
          </View>
          
          <View className="flex items-center gap-4 mt-3 text-sm text-gray-500">
            <Text>库存: {product.stock}件</Text>
            <Text>已售: {Math.floor(Math.random() * 100)}件</Text>
          </View>
        </CardContent>
      </Card>

      {/* 商品描述 */}
      {product.description && (
        <Card className="mt-2">
          <CardContent className="p-4">
            <Text className="block text-sm font-semibold text-gray-900 mb-3">
              商品详情
            </Text>
            <Text className="block text-sm text-gray-600 leading-relaxed">
              {product.description}
            </Text>
          </CardContent>
        </Card>
      )}

      {/* 商品参数 */}
      <Card className="mt-2">
        <CardContent className="p-4">
          <Text className="block text-sm font-semibold text-gray-900 mb-3">
            商品参数
          </Text>
          <View className="space-y-2">
            <View className="flex justify-between py-2 border-b border-gray-100">
              <Text className="text-sm text-gray-500">商品编号</Text>
              <Text className="text-sm">{product.id.slice(-8).toUpperCase()}</Text>
            </View>
            <View className="flex justify-between py-2 border-b border-gray-100">
              <Text className="text-sm text-gray-500">商品分类</Text>
              <Text className="text-sm">{product.category || '未分类'}</Text>
            </View>
            <View className="flex justify-between py-2">
              <Text className="text-sm text-gray-500">上架时间</Text>
              <Text className="text-sm">近期上架</Text>
            </View>
          </View>
        </CardContent>
      </Card>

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
          paddingBottom: '24px',
          zIndex: 50,
        }}
      >
        <View className="flex items-center gap-3">
          {/* 数量选择 */}
          <View className="flex items-center gap-3 bg-gray-50 rounded-lg px-3 py-2">
            <View
              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                quantity <= 1 ? 'bg-gray-200' : 'bg-red-600'
              }`}
              onClick={() => updateQuantity(-1)}
            >
              <Minus size={16} color={quantity <= 1 ? '#9ca3af' : '#fff'} />
            </View>
            <Text className="text-lg font-semibold w-8 text-center">{quantity}</Text>
            <View
              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                quantity >= product.stock ? 'bg-gray-200' : 'bg-red-600'
              }`}
              onClick={() => updateQuantity(1)}
            >
              <Plus size={16} color={quantity >= product.stock ? '#9ca3af' : '#fff'} />
            </View>
          </View>

          {/* 加入购物车 */}
          <Button
            variant="outline"
            className="flex-1"
            onClick={addToCart}
          >
            加入购物车
          </Button>

          {/* 立即购买 */}
          <Button
            className="flex-1"
            onClick={buyNow}
          >
            立即购买
          </Button>
        </View>
      </View>
    </View>
  )
}
