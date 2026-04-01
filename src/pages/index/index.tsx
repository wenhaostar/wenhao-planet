import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Search, Package, X } from 'lucide-react-taro'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Network } from '@/network'

interface Product {
  id: string
  name: string
  price: string
  images: string[]
  stock: number
  description?: string
}

export default function Index() {
  const [products, setProducts] = useState<Product[]>([])
  const [allProducts, setAllProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [isSearching, setIsSearching] = useState(false)

  useEffect(() => {
    loadProducts()
  }, [])

  const loadProducts = async () => {
    try {
      setLoading(true)
      const res = await Network.request({
        url: '/api/products',
        method: 'GET'
      })
      console.log('商品列表响应:', res.data)
      if (res.data?.data) {
        setProducts(res.data.data)
        setAllProducts(res.data.data)
      }
    } catch (error) {
      console.error('加载商品失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async () => {
    if (!searchKeyword.trim()) {
      setProducts(allProducts)
      setIsSearching(false)
      return
    }

    try {
      setIsSearching(true)
      setLoading(true)
      const res = await Network.request({
        url: '/api/products',
        method: 'GET',
        data: { search: searchKeyword.trim() }
      })
      console.log('搜索结果:', res.data)
      if (res.data?.data) {
        setProducts(res.data.data)
      }
    } catch (error) {
      console.error('搜索失败:', error)
      Taro.showToast({ title: '搜索失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const clearSearch = () => {
    setSearchKeyword('')
    setProducts(allProducts)
    setIsSearching(false)
  }

  const goToDetail = (productId: string) => {
    Taro.navigateTo({
      url: `/pages/detail/detail?id=${productId}`
    })
  }

  const addToCart = (product: Product, e: any) => {
    e.stopPropagation()
    // 购物车数据存储到本地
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
      <View className="bg-white px-4 py-3 sticky top-0 z-10">
        <View className="flex items-center gap-2 bg-gray-100 rounded-lg px-4 py-2">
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
        {searchKeyword && (
          <Button
            size="sm"
            className="mt-2 w-full"
            onClick={handleSearch}
          >
            搜索
          </Button>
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
            {isSearching && (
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
                className="overflow-hidden cursor-pointer"
                onClick={() => goToDetail(product.id)}
              >
                <View className="aspect-video bg-gray-100">
                  {product.images?.[0] ? (
                    <Image
                      src={product.images[0]}
                      className="w-full h-full object-cover"
                      mode="aspectFill"
                    />
                  ) : (
                    <View className="w-full h-full flex items-center justify-center">
                      <Package size={48} color="#d1d5db" />
                    </View>
                  )}
                </View>
                <CardContent className="p-3">
                  <Text className="block text-sm font-medium text-gray-900 line-clamp-2 mb-2">
                    {product.name}
                  </Text>
                  <View className="flex items-center justify-between">
                    <Text className="text-lg font-bold text-red-600">
                      ¥{product.price}
                    </Text>
                    <Button
                      size="sm"
                      onClick={(e) => addToCart(product, e)}
                      className="text-xs"
                    >
                      加入购物车
                    </Button>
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
