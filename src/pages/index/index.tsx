import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Search, Package, X, ArrowUpDown, RefreshCw } from 'lucide-react-taro'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Network } from '@/network'

interface Product {
  id: string
  name: string
  price: string
  images: string[]
  stock: number
  category?: string
  description?: string
  is_active: boolean
}

export default function Index() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  
  // 筛选和排序
  const [categories, setCategories] = useState<string[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const [sortBy, setSortBy] = useState<'default' | 'price_asc' | 'price_desc' | 'newest'>('default')
  const [showFilter, setShowFilter] = useState(false)
  
  // 下拉刷新
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    loadProducts()
  }, [])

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
        // 提取分类
        const cats = [...new Set(res.data.data.map((p: Product) => p.category).filter(Boolean))]
        setCategories(cats as string[])
      }
    } catch (error) {
      console.error('加载商品失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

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
        // 前端排序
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
  const handleCategoryChange = (category: string) => {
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

  // 添加到购物车
  const addToCart = (product: Product, e: any) => {
    e.stopPropagation()
    
    const cart = Taro.getStorageSync('cart') || []
    const existItem = cart.find((item: any) => item.productId === product.id)

    if (existItem) {
      existItem.quantity += 1
    } else {
      cart.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        image: product.images?.[0] || '',
        quantity: 1,
        selected: true
      })
    }

    Taro.setStorageSync('cart', cart)
    Taro.showToast({ title: '已加入购物车', icon: 'success' })
  }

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
          <Button
            size="sm"
            onClick={handleSearch}
          >
            搜索
          </Button>
        </View>
      </View>

      {/* 筛选栏 */}
      <View className="bg-white border-b border-gray-100">
        <View className="flex items-center justify-between px-4 py-2">
          {/* 分类筛选 */}
          <View className="flex items-center gap-2 overflow-x-auto flex-1">
            <Badge
              variant={selectedCategory === '' ? 'default' : 'outline'}
              className="whitespace-nowrap"
              onClick={() => handleCategoryChange('')}
            >
              全部
            </Badge>
            {categories.map((cat) => (
              <Badge
                key={cat}
                variant={selectedCategory === cat ? 'default' : 'outline'}
                className="whitespace-nowrap"
                onClick={() => handleCategoryChange(cat)}
              >
                {cat}
              </Badge>
            ))}
          </View>
          
          {/* 排序按钮 */}
          <View className="flex items-center gap-2">
            <View className="flex-shrink-0 ml-1 px-3 py-2 bg-gray-100 rounded-lg"
              onClick={() => setShowFilter(!showFilter)}
            >
              <ArrowUpDown size={16} color="#6b7280" />
            </View>
          </View>
        </View>

        {/* 排序选项 */}
        {showFilter && (
          <View className="px-4 py-2 bg-gray-50 border-t border-gray-100">
            <View className="flex items-center gap-2">
              {[
                { value: 'default', label: '默认' },
                { value: 'price_asc', label: '价格↑' },
                { value: 'price_desc', label: '价格↓' },
                { value: 'newest', label: '最新' },
              ].map((item) => (
                <View
                  key={item.value}
                  className={`px-3 py-1 rounded-full text-sm ${
                    sortBy === item.value
                      ? 'bg-red-600 text-white'
                      : 'bg-white text-gray-600 border border-gray-200'
                  }`}
                  onClick={() => handleSortChange(item.value)}
                >
                  <Text>{item.label}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* 搜索状态提示 */}
      {isSearching && !loading && (
        <View className="px-4 py-2 bg-gray-100">
          <Text className="text-sm text-gray-600">
            找到 {products.length} 个相关商品
          </Text>
        </View>
      )}

      {/* 下拉刷新提示 */}
      {refreshing && (
        <View className="flex items-center justify-center py-2 bg-gray-50">
          <RefreshCw size={16} color="#dc2626" className="animate-spin mr-2" />
          <Text className="text-sm text-gray-500">刷新中...</Text>
        </View>
      )}

      {/* 商品列表 */}
      <View className="p-4">
        {loading ? (
          <View className="flex flex-col items-center justify-center py-20">
            <Text className="text-gray-500">加载中...</Text>
          </View>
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
                onClick={() => {
                  clearSearch()
                  setSelectedCategory('')
                }}
              >
                查看全部商品
              </Button>
            )}
          </View>
        ) : (
          <>
            <View className="grid grid-cols-2 gap-3">
              {products.map((product) => (
                <Card
                  key={product.id}
                  className="overflow-hidden"
                  onClick={() => goToDetail(product.id)}
                >
                  <CardContent className="p-0">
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
                    <View className="p-3">
                      <Text className="block text-sm font-medium truncate">
                        {product.name}
                      </Text>
                      {product.category && (
                        <Badge variant="outline" className="mt-1">
                          {product.category}
                        </Badge>
                      )}
                      <View className="flex items-center justify-between mt-2">
                        <Text className="text-lg font-bold text-red-600">
                          ¥{product.price}
                        </Text>
                        <Button
                          size="sm"
                          onClick={(e) => addToCart(product, e)}
                        >
                          加入购物车
                        </Button>
                      </View>
                    </View>
                  </CardContent>
                </Card>
              ))}
            </View>
            
            {/* 下拉刷新按钮 */}
            <View className="mt-4 pb-4">
              <Button
                variant="outline"
                className="w-full"
                onClick={onRefresh}
                disabled={refreshing}
              >
                <RefreshCw size={16} color="#6b7280" className="mr-2" />
                {refreshing ? '刷新中...' : '下拉刷新'}
              </Button>
            </View>
          </>
        )}
      </View>
    </View>
  )
}
