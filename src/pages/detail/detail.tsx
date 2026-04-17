import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Minus, Plus, ShoppingCart, Heart, Share2, Package, Clock, Star, MessageCircle, ChevronLeft, ChevronRight, Shield, Truck } from 'lucide-react-taro'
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
  sales_count?: number
}

export default function Detail() {
  const [product, setProduct] = useState<Product | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [isFavorite, setIsFavorite] = useState(false)
  const [reviews, setReviews] = useState<any[]>([])
  const [reviewsStats, setReviewsStats] = useState({ avgRating: 0, total: 0 })
  const [similarProducts, setSimilarProducts] = useState<Product[]>([])

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params
    if (params?.id) {
      loadProduct(params.id)
      checkFavorite(params.id)
      loadReviews(params.id)
      loadSimilarProducts(params.id)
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

  const loadSimilarProducts = async (productId: string) => {
    try {
      const res = await Network.request({
        url: '/api/products',
        method: 'GET',
        data: { limit: 4 }
      })
      if (res.data?.data) {
        setSimilarProducts(res.data.data.filter((p: Product) => p.id !== productId).slice(0, 4))
      }
    } catch (error) {
      console.error('加载相似商品失败:', error)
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
    Taro.showToast({ title: '点击右上角分享', icon: 'none' })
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

  const goToCart = () => {
    Taro.switchTab({ url: '/pages/cart/cart' })
  }

  const goToSimilar = (productId: string) => {
    Taro.navigateTo({ url: `/pages/detail/detail?id=${productId}` })
  }

  const renderSkeleton = () => (
    <View className="min-h-screen bg-gray-50">
      <View className="bg-white">
        <Skeleton className="aspect-square" />
      </View>
      <Card className="mt-2 mx-4">
        <CardContent className="p-4">
          <Skeleton className="h-6 w-3/4 mb-3" />
          <Skeleton className="h-8 w-1/3 mb-2" />
          <Skeleton className="h-4 w-1/4" />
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

  const originalPrice = (parseFloat(product.price) * 1.2).toFixed(0)
  const discount = Math.round((1 - parseFloat(product.price) / parseFloat(originalPrice)) * 100)
  const salesCount = product.sales_count || Math.floor(Math.random() * 100)

  return (
    <View className="min-h-screen bg-gray-50 pb-28">
      {/* 商品图片轮播 */}
      <View className="bg-white relative">
        <View className="aspect-square bg-gray-100 relative">
          {product.images?.length > 0 ? (
            <>
              <Image
                src={product.images[currentImageIndex]}
                className="w-full h-full"
                mode="aspectFill"
              />
              {/* 图片指示器 */}
              <View className="absolute bottom-3 left-0 right-0 flex justify-center">
                <View className="flex gap-1.5 bg-black bg-opacity-30 rounded-full px-3 py-1">
                  {product.images.map((_, index) => (
                    <View
                      key={index}
                      className={`w-2 h-2 rounded-full ${
                        index === currentImageIndex ? 'bg-white' : 'bg-white bg-opacity-50'
                      }`}
                    />
                  ))}
                </View>
              </View>
              {/* 左右滑动按钮 */}
              {product.images.length > 1 && (
                <>
                  <View
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black bg-opacity-30 flex items-center justify-center"
                    onClick={() => setCurrentImageIndex(Math.max(0, currentImageIndex - 1))}
                  >
                    <ChevronLeft size={20} color="#fff" />
                  </View>
                  <View
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black bg-opacity-30 flex items-center justify-center"
                    onClick={() => setCurrentImageIndex(Math.min(product.images.length - 1, currentImageIndex + 1))}
                  >
                    <ChevronRight size={20} color="#fff" />
                  </View>
                </>
              )}
            </>
          ) : (
            <View className="w-full h-full flex items-center justify-center">
              <Package size={64} color="#d1d5db" />
            </View>
          )}
        </View>
        
        {/* 图片计数 */}
        <View className="absolute top-3 right-3 bg-black bg-opacity-40 rounded-full px-2 py-1">
          <Text className="text-xs text-white">{currentImageIndex + 1}/{product.images.length}</Text>
        </View>
        
        {/* 返回按钮 */}
        <View className="absolute top-3 left-3">
          <View
            className="w-9 h-9 rounded-full bg-black bg-opacity-30 flex items-center justify-center"
            onClick={() => Taro.navigateBack()}
          >
            <ChevronLeft size={20} color="#fff" />
          </View>
        </View>
        
        {/* 分享按钮 */}
        <View className="absolute top-3 right-12">
          <View
            className="w-9 h-9 rounded-full bg-black bg-opacity-30 flex items-center justify-center"
            onClick={shareProduct}
          >
            <Share2 size={18} color="#fff" />
          </View>
        </View>
      </View>

      {/* 商品信息卡片 */}
      <Card className="mx-4 -mt-4 relative z-10">
        <CardContent className="p-4">
          {/* 价格和标签 */}
          <View className="flex items-start justify-between mb-3">
            <View>
              <View className="flex items-baseline gap-2">
                <Text className="text-2xl font-bold text-red-600">
                  ¥{product.price}
                </Text>
                <Text className="text-sm text-gray-400 line-through">
                  ¥{originalPrice}
                </Text>
              </View>
              {discount > 0 && (
                <View className="inline-block mt-1 px-2 py-1 bg-red-600 rounded">
                  <Text className="text-xs text-white">省 ¥{(parseFloat(originalPrice) - parseFloat(product.price)).toFixed(0)}</Text>
                </View>
              )}
            </View>
            <View className="flex gap-2">
              <View
                className={`p-3 rounded-full ${isFavorite ? 'bg-red-50' : 'bg-gray-100'}`}
                onClick={toggleFavorite}
              >
                <Heart
                  size={20}
                  color={isFavorite ? '#dc2626' : '#6b7280'}
                  filled={isFavorite}
                />
              </View>
            </View>
          </View>
          
          {/* 商品名称 */}
          <Text className="block text-base font-semibold text-gray-900 leading-snug mb-3">
            {product.name}
          </Text>
          
          {/* 标签 */}
          <View className="flex items-center gap-2 flex-wrap mb-3">
            {product.category && (
              <Badge variant="outline" className="text-xs">{product.category}</Badge>
            )}
            {product.category && NEXT_DAY_CATEGORIES.includes(product.category) && (
              <View className="flex items-center gap-2 px-2 py-1 bg-orange-50 rounded-full">
                <Clock size={12} color="#f97316" />
                <Text className="text-xs text-orange-600 font-medium">次日达</Text>
              </View>
            )}
            <View className="flex items-center gap-2 px-2 py-1 bg-green-50 rounded-full">
              <Shield size={12} color="#22c55e" />
              <Text className="text-xs text-green-600 font-medium">正品保障</Text>
            </View>
          </View>
          
          {/* 统计数据 */}
          <View className="flex items-center gap-4 text-sm text-gray-500 border-t border-gray-100 pt-3">
            <View className="flex items-center gap-1">
              <Star size={14} color="#f59e0b" filled />
              <Text>{reviewsStats.avgRating.toFixed(1)} 分</Text>
            </View>
            <View className="w-px h-4 bg-gray-200" />
            <Text>销量 {salesCount}+</Text>
            <View className="w-px h-4 bg-gray-200" />
            <Text className={product.stock > 10 ? 'text-green-600' : 'text-orange-500'}>
              {product.stock > 10 ? '库存充足' : `仅剩 ${product.stock} 件`}
            </Text>
          </View>
        </CardContent>
      </Card>

      {/* 配送信息 */}
      <Card className="mx-4 mt-3">
        <CardContent className="p-4">
          <View className="flex items-center gap-2 mb-2">
            <Truck size={16} color="#dc2626" />
            <Text className="text-sm font-medium text-gray-900">配送说明</Text>
          </View>
          <View className="flex flex-col gap-2">
            <View className="flex items-center gap-2">
              <View className="w-2 h-2 rounded-full bg-green-500" />
              <Text className="text-sm text-gray-600">支持自提和送货上门</Text>
            </View>
            {product.category && NEXT_DAY_CATEGORIES.includes(product.category) && (
              <View className="flex items-center gap-2">
                <View className="w-2 h-2 rounded-full bg-orange-500" />
                <Text className="text-sm text-gray-600">生鲜水果类享受次日达配送服务</Text>
              </View>
            )}
          </View>
        </CardContent>
      </Card>

      {/* 商品描述 */}
      {product.description && (
        <Card className="mx-4 mt-3">
          <CardContent className="p-4">
            <View className="flex items-center gap-2 mb-3">
              <View className="w-1 h-4 bg-red-600 rounded-full" />
              <Text className="text-sm font-semibold text-gray-900">商品详情</Text>
            </View>
            <Text className="block text-sm text-gray-600 leading-relaxed">
              {product.description}
            </Text>
          </CardContent>
        </Card>
      )}

      {/* 商品评价 */}
      <Card className="mx-4 mt-3">
        <CardContent className="p-4">
          <View className="flex items-center justify-between mb-4">
            <View className="flex items-center gap-2">
              <MessageCircle size={18} color="#dc2626" />
              <Text className="font-semibold">商品评价</Text>
              <View className="flex items-center gap-1 ml-1">
                <Star size={14} color="#f59e0b" filled />
                <Text className="text-sm text-amber-500 font-medium">{reviewsStats.avgRating.toFixed(1)}</Text>
                <Text className="text-xs text-gray-400">({reviewsStats.total}条)</Text>
              </View>
            </View>
          </View>

          {reviews.length > 0 ? (
            <View className="space-y-4">
              {reviews.slice(0, 2).map((review: any) => (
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
            <View className="text-center py-4">
              <Text className="text-gray-400 text-sm">暂无评价，看看其他商品吧</Text>
            </View>
          )}
        </CardContent>
      </Card>

      {/* 相似推荐 */}
      {similarProducts.length > 0 && (
        <Card className="mx-4 mt-3 mb-4">
          <CardContent className="p-4">
            <View className="flex items-center gap-2 mb-3">
              <Text className="text-sm font-semibold text-gray-900">相似推荐</Text>
            </View>
            <View className="flex gap-3 overflow-x-auto">
              {similarProducts.map((item) => (
                <View
                  key={item.id}
                  className="w-24 flex-shrink-0"
                  onClick={() => goToSimilar(item.id)}
                >
                  <View className="w-24 h-24 bg-gray-100 rounded-lg overflow-hidden">
                    {item.images?.[0] ? (
                      <Image src={item.images[0]} className="w-full h-full" mode="aspectFill" />
                    ) : (
                      <View className="w-full h-full flex items-center justify-center">
                        <Package size={24} color="#d1d5db" />
                      </View>
                    )}
                  </View>
                  <Text className="block text-xs text-gray-700 mt-2 line-clamp-1">{item.name}</Text>
                  <Text className="block text-sm text-red-600 font-medium">¥{item.price}</Text>
                </View>
              ))}
            </View>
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
          paddingBottom: '24px',
          zIndex: 50,
        }}
      >
        <View className="flex items-center gap-3">
          {/* 购物车入口 */}
          <View
            className="relative p-2"
            onClick={goToCart}
          >
            <ShoppingCart size={24} color="#6b7280" />
            <View className="absolute -top-1 -right-1 bg-red-600 rounded-full w-4 h-4 flex items-center justify-center">
              <Text className="text-xs text-white text-center">0</Text>
            </View>
          </View>
          
          {/* 数量选择 */}
          <View className="flex items-center gap-2 bg-gray-50 rounded-lg px-2 py-1">
            <View
              className={`w-7 h-7 rounded-full flex items-center justify-center ${
                quantity <= 1 ? 'bg-gray-200' : 'bg-red-600'
              }`}
              onClick={() => updateQuantity(-1)}
            >
              <Minus size={14} color={quantity <= 1 ? '#9ca3af' : '#fff'} />
            </View>
            <Text className="text-base font-semibold w-8 text-center">{quantity}</Text>
            <View
              className={`w-7 h-7 rounded-full flex items-center justify-center ${
                quantity >= product.stock ? 'bg-gray-200' : 'bg-red-600'
              }`}
              onClick={() => updateQuantity(1)}
            >
              <Plus size={14} color={quantity >= product.stock ? '#9ca3af' : '#fff'} />
            </View>
          </View>

          {/* 加入购物车 */}
          <Button
            variant="outline"
            className="flex-1"
            onClick={addToCart}
          >
            <Text className="text-sm">加入购物车</Text>
          </Button>

          {/* 立即购买 */}
          <Button
            className="flex-1 bg-gradient-to-r from-red-500 to-red-600"
            onClick={buyNow}
          >
            <Text className="text-sm text-white font-medium">立即购买</Text>
          </Button>
        </View>
      </View>
    </View>
  )
}
