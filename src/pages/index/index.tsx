import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Search, Package, X, RefreshCw, ShoppingCart, TrendingUp, Clock, ChevronRight, Heart, Plus, Check } from 'lucide-react-taro'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Network } from '@/network'

// 固定分类列表
const FIXED_CATEGORIES = [
  { name: '零食', icon: '🍪', isNextDay: false, type: 'product' },
  { name: '饮品', icon: '🥤', isNextDay: false, type: 'product' },
  { name: '水果', icon: '🍇', isNextDay: true, type: 'product' },
  { name: '早餐', icon: '🥐', isNextDay: true, type: 'product' },
  { name: '代收发快递', icon: '📦', isNextDay: false, type: 'service' },
  { name: '外卖代取', icon: '🛵', isNextDay: false, type: 'service' },
]

// 次日达分类列表
const NEXT_DAY_CATEGORIES = ['水果', '早餐']

interface Product {
  id: string
  name: string
  price: string
  images: string[]
  stock: number
  category?: string
  description?: string
  is_active: boolean
  sales_count?: number
  rating?: number
  weight?: number // 用于快递重量计算
  isFavorite?: boolean
}

export default function Index() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'newest'>('default')
  const [banners, setBanners] = useState<any[]>([])
  const [currentBanner, setCurrentBanner] = useState(0)
  const [hotProducts, setHotProducts] = useState<Product[]>([])
  const [favorites, setFavorites] = useState<string[]>([])
  const [addingToCart, setAddingToCart] = useState<string | null>(null)
  
  // 下拉刷新
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    loadProducts()
    loadBanners()
    loadHotProducts()
    loadFavorites()
  }, [])

  // 加载收藏列表
  const loadFavorites = async () => {
    try {
      const userId = Taro.getStorageSync('userId')
      if (!userId) return
      
      const res = await Network.request({
        url: '/api/favorites',
        method: 'GET',
        data: { user_id: userId }
      })
      if (res.data?.data) {
        setFavorites(res.data.data.map((f: any) => f.product_id))
      }
    } catch (error) {
      console.error('加载收藏失败:', error)
    }
  }

  // 加载商品列表
  const loadProducts = async (params?: any) => {
    try {
      setLoading(true)
      const res = await Network.request({
        url: '/api/products',
        method: 'GET',
        data: params
      })
      console.log('商品列表响应:', res.data)
      if (res.data?.data) {
        setProducts(res.data.data)
      }
    } catch (error) {
      console.error('加载商品失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  // 加载轮播图
  const loadBanners = async () => {
    try {
      const res = await Network.request({
        url: '/api/banners',
        method: 'GET'
      })
      if (res.data?.data) {
        setBanners(res.data.data)
      }
    } catch (error) {
      console.error('加载轮播图失败:', error)
    }
  }

  // 加载热门商品
  const loadHotProducts = async () => {
    try {
      const res = await Network.request({
        url: '/api/products',
        method: 'GET',
        data: { sort: 'sales', limit: 6 }
      })
      if (res.data?.data) {
        setHotProducts(res.data.data.slice(0, 6))
      }
    } catch (error) {
      console.error('加载热门商品失败:', error)
    }
  }

  // 轮播图自动切换
  useEffect(() => {
    if (banners.length <= 1) return
    const timer = setInterval(() => {
      setCurrentBanner((prev) => (prev + 1) % banners.length)
    }, 3000)
    return () => clearInterval(timer)
  }, [banners.length])

  // 搜索商品
  const handleSearch = async () => {
    if (!searchKeyword.trim()) {
      clearSearch()
      return
    }

    try {
      setIsSearching(true)
      setLoading(true)
      const params: any = { search: searchKeyword.trim() }
      if (selectedCategory) params.category = selectedCategory
      
      const res = await Network.request({
        url: '/api/products',
        method: 'GET',
        data: params
      })
      console.log('搜索结果:', res.data)
      if (res.data?.data) {
        let results = res.data.data
        results = sortProducts(results, sortBy)
        setProducts(results)
      }
    } catch (error) {
      console.error('搜索失败:', error)
      Taro.showToast({ title: '搜索失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  // 清除搜索
  const clearSearch = () => {
    setSearchKeyword('')
    setIsSearching(false)
    setSelectedCategory('')
    setSortBy('default')
    loadProducts()
  }

  // 排序商品
  const sortProducts = (productList: Product[], sort: string) => {
    const sorted = [...productList]
    switch (sort) {
      case 'price_asc':
        return sorted.sort((a, b) => parseFloat(a.price) - parseFloat(b.price))
      case 'price_desc':
        return sorted.sort((a, b) => parseFloat(b.price) - parseFloat(a.price))
      case 'newest':
        return sorted.sort((a, b) => (a.id > b.id ? -1 : 1))
      default:
        return sorted
    }
  }

  // 切换分类
  const handleCategoryChange = (category: string, type: string) => {
    // 服务类分类跳转到服务页面
    if (type === 'service') {
      if (category === '代收发快递') {
        Taro.navigateTo({ url: '/pages/express/express' })
      } else if (category === '外卖代取') {
        Taro.navigateTo({ url: '/pages/takeout/takeout' })
      }
      return
    }
    
    // 商品类分类进行筛选
    const newCategory = selectedCategory === category ? '' : category
    setSelectedCategory(newCategory)
    applyFilters(newCategory, sortBy)
  }

  // 切换排序
  const handleSortChange = (sort: string) => {
    setSortBy(sort as any)
    applyFilters(selectedCategory, sort as any)
  }

  // 应用筛选
  const applyFilters = async (category: string, sort: string) => {
    try {
      setLoading(true)
      const params: any = {}
      if (searchKeyword.trim()) params.search = searchKeyword.trim()
      if (category) params.category = category
      
      const res = await Network.request({
        url: '/api/products',
        method: 'GET',
        data: params
      })
      if (res.data?.data) {
        let results = res.data.data
        results = sortProducts(results, sort)
        setProducts(results)
      }
    } catch (error) {
      console.error('筛选失败:', error)
    } finally {
      setLoading(false)
    }
  }

  // 下拉刷新
  const onRefresh = async () => {
    setRefreshing(true)
    setSearchKeyword('')
    setIsSearching(false)
    setSelectedCategory('')
    setSortBy('default')
    await loadProducts()
    setRefreshing(false)
    Taro.showToast({ title: '刷新成功', icon: 'success' })
  }

  // 跳转商品详情
  const goToDetail = (productId: string) => {
    Taro.navigateTo({
      url: `/pages/detail/detail?id=${productId}`
    })
  }

  // 添加到购物车（带动画）
  const addToCart = async (product: Product, e: any) => {
    e.stopPropagation()
    
    if (product.stock <= 0) {
      Taro.showToast({ title: '商品已售罄', icon: 'none' })
      return
    }
    
    // 显示加载动画
    setAddingToCart(product.id)
    
    // 震动反馈
    if (Taro.getEnv() === Taro.ENV_TYPE.WEAPP) {
      Taro.vibrateShort({ type: 'light' })
    }
    
    const cart = Taro.getStorageSync('cart') || []
    const existItem = cart.find((item: any) => item.productId === product.id)

    if (existItem) {
      if (existItem.quantity >= product.stock) {
        setAddingToCart(null)
        Taro.showToast({ title: '库存不足', icon: 'none' })
        return
      }
      existItem.quantity += 1
    } else {
      cart.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        image: product.images?.[0] || '',
        quantity: 1,
        selected: true,
        stock: product.stock,
        category: product.category,
        weight: product.weight
      })
    }

    Taro.setStorageSync('cart', cart)
    
    // 延迟关闭动画，显示成功提示
    setTimeout(() => {
      setAddingToCart(null)
      Taro.showToast({ title: '已加入购物车', icon: 'success' })
    }, 300)
  }

  // 切换收藏
  const toggleFavorite = async (productId: string, e: any) => {
    e.stopPropagation()
    
    const userId = Taro.getStorageSync('userId')
    if (!userId) {
      Taro.showToast({ title: '请先登录', icon: 'none' })
      return
    }

    // 震动反馈
    if (Taro.getEnv() === Taro.ENV_TYPE.WEAPP) {
      Taro.vibrateShort({ type: 'light' })
    }
    
    try {
      const isFavorite = favorites.includes(productId)
      
      if (isFavorite) {
        await Network.request({
          url: '/api/favorites/remove',
          method: 'POST',
          data: { user_id: userId, product_id: productId }
        })
        setFavorites(favorites.filter(id => id !== productId))
        Taro.showToast({ title: '已取消收藏', icon: 'success' })
      } else {
        await Network.request({
          url: '/api/favorites/add',
          method: 'POST',
          data: { user_id: userId, product_id: productId }
        })
        setFavorites([...favorites, productId])
        Taro.showToast({ title: '收藏成功', icon: 'success' })
      }
    } catch (error) {
      console.error('收藏操作失败:', error)
      Taro.showToast({ title: '操作失败', icon: 'none' })
    }
  }

  // 跳转购物车
  const goToCart = () => {
    Taro.switchTab({ url: '/pages/cart/cart' })
  }

  // 获取购物车数量
  const getCartCount = () => {
    const cart = Taro.getStorageSync('cart') || []
    return cart.reduce((sum: number, item: any) => sum + item.quantity, 0)
  }

  // 渲染骨架屏
  const renderSkeleton = () => (
    <View className="min-h-screen bg-gray-50">
      <View className="bg-white px-4 py-3">
        <Skeleton className="h-10 w-full rounded-lg" />
      </View>
      <View className="bg-white px-4 py-2 border-b border-gray-100">
        <View className="flex gap-2">
          <Skeleton className="h-8 w-16 rounded-full" />
          <Skeleton className="h-8 w-16 rounded-full" />
          <Skeleton className="h-8 w-16 rounded-full" />
        </View>
      </View>
      <View className="p-4 grid grid-cols-2 gap-3">
        {[1, 2, 3, 4, 5, 6].map(i => (
          <Card key={i}>
            <CardContent className="p-0">
              <Skeleton className="w-full h-36" />
              <View className="p-3">
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-16" />
              </View>
            </CardContent>
          </Card>
        ))}
      </View>
    </View>
  )

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 搜索栏 */}
      <View className="bg-white px-4 py-3 sticky top-0 z-10 shadow-sm">
        <View className="flex items-center gap-2">
          <View className="flex-1 flex items-center gap-2 bg-gray-100 rounded-lg px-4 py-2">
            <Search size={20} color="#9ca3af" />
            <View className="flex-1">
              <Input
                className="bg-transparent border-none text-sm"
                placeholder="搜索商品名称"
                value={searchKeyword}
                onInput={(e) => setSearchKeyword(e.detail.value)}
                onConfirm={handleSearch}
              />
            </View>
            {searchKeyword && (
              <View onClick={clearSearch}>
                <X size={20} color="#9ca3af" />
              </View>
            )}
          </View>
          <View className="relative">
            <Button
              size="sm"
              onClick={goToCart}
            >
              <ShoppingCart size={18} color="#fff" />
            </Button>
            {getCartCount() > 0 && (
              <View className="absolute -top-1 -right-1 bg-red-600 rounded-full w-5 h-5 flex items-center justify-center">
                <Text className="text-xs text-white">{getCartCount() > 99 ? '99+' : getCartCount()}</Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* 分类筛选栏 */}
      <View className="bg-white border-b border-gray-100">
        <View className="flex items-center px-4 py-3 overflow-x-auto" style={{ whiteSpace: 'nowrap' }}>
          {FIXED_CATEGORIES.map((cat) => (
            <View
              key={cat.name}
              className={`inline-flex items-center gap-1 mr-3 px-4 py-2 rounded-full ${
                selectedCategory === cat.name ? 'bg-red-600' : 'bg-gray-100'
              }`}
              onClick={() => handleCategoryChange(cat.name, cat.type)}
            >
              <Text>{cat.icon}</Text>
              <Text className={selectedCategory === cat.name ? 'text-white' : 'text-gray-700'}>{cat.name}</Text>
              {cat.isNextDay && (
                <View className="ml-1 px-1 py-0 bg-orange-500 rounded">
                  <Text className="text-xs text-white">次日达</Text>
                </View>
              )}
            </View>
          ))}
        </View>
      </View>

      {/* 轮播图 */}
      {!isSearching && !selectedCategory && banners.length > 0 && (
        <View className="relative bg-white">
          <View className="relative h-40 overflow-hidden">
            {banners.map((banner, index) => (
              <View
                key={banner.id}
                className="absolute inset-0 transition-opacity duration-300"
                style={{ opacity: index === currentBanner ? 1 : 0 }}
                onClick={() => {
                  if (banner.link_url) {
                    Taro.navigateTo({ url: banner.link_url })
                  }
                }}
              >
                <Image
                  src={banner.image_url}
                  className="w-full h-full"
                  mode="aspectFill"
                />
              </View>
            ))}
          </View>
          {banners.length > 1 && (
            <View className="absolute bottom-2 left-0 right-0 flex justify-center gap-1">
              {banners.map((_, index) => (
                <View
                  key={index}
                  className={`w-2 h-2 rounded-full ${index === currentBanner ? 'bg-red-600' : 'bg-white bg-opacity-60'}`}
                />
              ))}
            </View>
          )}
        </View>
      )}

      {/* 热门推荐 */}
      {!isSearching && !selectedCategory && hotProducts.length > 0 && (
        <View className="bg-white mb-2">
          <View className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <View className="flex items-center gap-2">
              <TrendingUp size={18} color="#dc2626" />
              <Text className="font-semibold">热门推荐</Text>
            </View>
            <View className="flex items-center" onClick={() => handleSortChange('default')}>
              <Text className="text-sm text-gray-500">查看更多</Text>
              <ChevronRight size={16} color="#9ca3af" />
            </View>
          </View>
          <View className="flex overflow-x-auto px-4 py-3" style={{ whiteSpace: 'nowrap' }}>
            {hotProducts.map((product) => (
              <View
                key={product.id}
                className="inline-block w-28 mr-3"
                onClick={() => goToDetail(product.id)}
              >
                <View className="w-28 h-28 bg-gray-100 rounded-lg overflow-hidden">
                  {product.images?.[0] ? (
                    <Image
                      src={product.images[0]}
                      className="w-full h-full"
                      mode="aspectFill"
                    />
                  ) : (
                    <View className="w-full h-full flex items-center justify-center">
                      <Package size={32} color="#d1d5db" />
                    </View>
                  )}
                </View>
                <Text className="block text-sm mt-2 line-clamp-1">{product.name}</Text>
                <Text className="block text-sm font-bold text-red-600 mt-1">¥{product.price}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* 排序栏 */}
      <View className="bg-white px-4 py-2 flex items-center justify-between border-b border-gray-100">
        <View className="flex items-center gap-4">
          {[
            { value: 'default', label: '综合' },
            { value: 'newest', label: '最新' },
            { value: 'price_asc', label: '价格↑' },
            { value: 'price_desc', label: '价格↓' },
          ].map((item) => (
            <View
              key={item.value}
              className={`text-sm ${sortBy === item.value ? 'text-red-600 font-medium' : 'text-gray-600'}`}
              onClick={() => handleSortChange(item.value)}
            >
              <Text>{item.label}</Text>
            </View>
          ))}
        </View>
        <View
          className="flex items-center gap-1 text-sm text-gray-600"
          onClick={onRefresh}
        >
          <RefreshCw size={16} color="#6b7280" className={refreshing ? 'animate-spin' : ''} />
        </View>
      </View>

      {/* 搜索状态提示 */}
      {isSearching && !loading && (
        <View className="px-4 py-2 bg-gray-100">
          <Text className="text-sm text-gray-600">
            找到 {products.length} 个相关商品
          </Text>
        </View>
      )}

      {/* 商品列表 */}
      <View className="p-4">
        {loading ? (
          renderSkeleton()
        ) : products.length === 0 ? (
          <View className="flex flex-col items-center justify-center py-20">
            <Package size={64} color="#d1d5db" />
            <Text className="block text-gray-500 mt-4">
              {isSearching ? '未找到相关商品' : '暂无商品'}
            </Text>
            {(isSearching || selectedCategory) && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={clearSearch}
              >
                查看全部商品
              </Button>
            )}
          </View>
        ) : (
          <View className="grid grid-cols-2 gap-3">
            {products.map((product) => (
              <Card
                key={product.id}
                className="overflow-hidden"
                onClick={() => goToDetail(product.id)}
              >
                <CardContent className="p-0">
                  <View className="relative">
                    {product.images?.[0] ? (
                      <Image
                        src={product.images[0]}
                        className="w-full h-36"
                        mode="aspectFill"
                      />
                    ) : (
                      <View className="w-full h-36 bg-gray-100 flex items-center justify-center">
                        <Package size={48} color="#d1d5db" />
                      </View>
                    )}
                    {product.stock <= 0 && (
                      <View className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                        <Text className="text-white font-medium">已售罄</Text>
                      </View>
                    )}
                    {/* 收藏按钮 */}
                    <View
                      className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white bg-opacity-90 flex items-center justify-center shadow-sm"
                      onClick={(e) => toggleFavorite(product.id, e)}
                    >
                      <Heart
                        size={18}
                        color={favorites.includes(product.id) ? '#dc2626' : '#9ca3af'}
                        filled={favorites.includes(product.id)}
                      />
                    </View>
                  </View>
                  <View className="p-3">
                    <Text className="block text-sm font-medium truncate">
                      {product.name}
                    </Text>
                    <View className="flex items-center gap-2 mt-1 flex-wrap">
                      {product.category && (
                        <Badge variant="outline" className="text-xs">
                          {product.category}
                        </Badge>
                      )}
                      {product.category && NEXT_DAY_CATEGORIES.includes(product.category) && (
                        <View className="flex items-center gap-1 px-2 py-0 bg-orange-50 rounded">
                          <Clock size={12} color="#f97316" />
                          <Text className="text-xs text-orange-600">次日达</Text>
                        </View>
                      )}
                      {product.sales_count && product.sales_count > 0 && (
                        <View className="flex items-center gap-1">
                          <TrendingUp size={12} color="#9ca3af" />
                          <Text className="text-xs text-gray-500">{product.sales_count}已售</Text>
                        </View>
                      )}
                    </View>
                    <View className="flex items-center justify-between mt-2">
                      <Text className="text-lg font-bold text-red-600">
                        ¥{product.price}
                      </Text>
                      <View
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          addingToCart === product.id 
                            ? 'bg-green-500' 
                            : 'bg-red-600'
                        }`}
                        onClick={(e) => addToCart(product, e)}
                      >
                        {addingToCart === product.id ? (
                          <Check size={18} color="#fff" />
                        ) : (
                          <Plus size={18} color="#fff" />
                        )}
                      </View>
                    </View>
                  </View>
                </CardContent>
              </Card>
            ))}
          </View>
        )}
      </View>
    </View>
  )
}
