import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Minus, Plus, ShoppingCart, Heart, Share2, Package, Clock, Star, MessageCircle } from 'lucide-react-taro'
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
  const [reviews, setReviews] = useState<any[]>([])
  const [reviewsStats, setReviewsStats] = useState({ avgRating: 0, total: 0 })

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params
    if (params?.id) {
      loadProduct(params.id)
      checkFavorite(params.id)
      loadReviews(params.id)
    }
  }, [])

  const checkFavorite = async (productId: string) => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) return
    
    try {
      const res = await Network.request({
        url: '/api/favorites/check',
        data: { user_id: userId, product_id: productId }
      })
      if (res.data?.data) {
        setIsFavorite(res.data.data.isFavorite)
      }
    } catch (error) {
      console.error('检查收藏状态失败:', error)
    }
  }

  const loadReviews = async (productId: string) => {
    try {
      const res = await Network.request({
        url: '/api/reviews',
        data: { product_id: productId, limit: 5 }
      })
      if (res.data?.data) {
        setReviews(res.data.data.reviews || [])
        setReviewsStats({
          avgRating: res.data.data.avgRating || 0,
          total: res.data.data.total || 0
        })
      }
    } catch (error) {
      console.error('加载评价失败:', error)
    }
  }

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

  const toggleFavorite = async () => {
    if (!product) return
    
    const userId = Taro.getStorageSync('userId')
    if (!userId) {
      Taro.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    
    try {
      if (isFavorite) {
        await Network.request({
          url: '/api/favorites',
          method: 'DELETE',
          data: { user_id: userId, product_id: product.id }
        })
        Taro.showToast({ title: '已取消收藏', icon: 'success' })
      } else {
        await Network.request({
          url: '/api/favorites',
          method: 'POST',
          data: { user_id: userId, product_id: product.id }
        })
        Taro.showToast({ title: '已收藏', icon: 'success' })
      }
      setIsFavorite(!isFavorite)
    } catch (error) {
      console.error('收藏操作失败:', error)
      Taro.showToast({ title: '操作失败', icon: 'none' })
    }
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

      {/* 商品评价 */}
      <Card className="mt-2">
        <CardContent className="p-4">
          <View className="flex items-center justify-between mb-4">
            <View className="flex items-center gap-2">
              <MessageCircle size={18} color="#dc2626" />
              <Text className="font-semibold">商品评价</Text>
              <View className="flex items-center gap-1 ml-2">
                <Star size={14} color="#f59e0b" filled />
                <Text className="text-sm text-amber-500">{reviewsStats.avgRating.toFixed(1)}</Text>
                <Text className="text-xs text-gray-400">({reviewsStats.total}条)</Text>
              </View>
            </View>
            {reviewsStats.total > 0 && (
              <Text 
                className="text-xs text-red-600"
                onClick={() => Taro.navigateTo({ url: `/pages/product-reviews/product-reviews?id=${product.id}` })}
              >
                查看全部
              </Text>
            )}
          </View>

          {reviews.length > 0 ? (
            <View className="space-y-4">
              {reviews.slice(0, 3).map((review: any) => (
                <View key={review.id} className="pb-4 border-b border-gray-100 last:border-0 last:pb-0">
                  <View className="flex items-center gap-2 mb-2">
                    <View className="flex items-center">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star 
                          key={star} 
                          size={12} 
                          color="#f59e0b" 
                          filled={star <= review.rating}
                        />
                      ))}
                    </View>
                    <Text className="text-xs text-gray-500">
                      {new Date(review.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  {review.content && (
                    <Text className="text-sm text-gray-700 leading-relaxed">{review.content}</Text>
                  )}
                  {review.merchant_reply && (
                    <View className="mt-2 bg-gray-50 rounded-lg p-2">
                      <Text className="text-xs text-gray-500">商家回复：</Text>
                      <Text className="text-xs text-gray-600">{review.merchant_reply}</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          ) : (
            <View className="text-center py-6">
              <Text className="text-gray-400 text-sm">暂无评价</Text>
            </View>
          )}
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
