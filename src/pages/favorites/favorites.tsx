import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Heart, Package, Trash2 } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Network } from '@/network'

interface FavoriteItem {
  id: string
  created_at: string
  product: {
    id: string
    name: string
    price: string
    images: string[]
    stock: number
    category: string
  }
}

export default function Favorites() {
  const [favorites, setFavorites] = useState<FavoriteItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadFavorites()
  }, [])

  Taro.useDidShow(() => {
    loadFavorites()
  })

  const loadFavorites = async () => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const res = await Network.request({
        url: '/api/favorites',
        data: { user_id: userId }
      })

      if (res.data?.data) {
        setFavorites(res.data.data)
      }
    } catch (error) {
      console.error('加载收藏失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const removeFavorite = async (productId: string) => {
    const userId = Taro.getStorageSync('userId')
    
    Taro.showModal({
      title: '提示',
      content: '确定取消收藏吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await Network.request({
              url: '/api/favorites',
              method: 'DELETE',
              data: { user_id: userId, product_id: productId }
            })
            Taro.showToast({ title: '已取消收藏', icon: 'success' })
            loadFavorites()
          } catch (error) {
            Taro.showToast({ title: '操作失败', icon: 'none' })
          }
        }
      }
    })
  }

  const goToDetail = (productId: string) => {
    Taro.navigateTo({ url: `/pages/detail/detail?id=${productId}` })
  }

  const addToCart = (item: FavoriteItem, e: any) => {
    e.stopPropagation()
    
    const product = item.product
    if (product.stock <= 0) {
      Taro.showToast({ title: '商品已售罄', icon: 'none' })
      return
    }

    const cart = Taro.getStorageSync('cart') || []
    const existItem = cart.find((i: any) => i.productId === product.id)

    if (existItem) {
      if (existItem.quantity >= product.stock) {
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
        category: product.category
      })
    }

    Taro.setStorageSync('cart', cart)
    Taro.showToast({ title: '已加入购物车', icon: 'success' })
  }

  if (loading) {
    return (
      <View className="min-h-screen bg-gray-50 p-4">
        {[1, 2, 3].map(i => (
          <Card key={i} className="mb-3">
            <CardContent className="p-4">
              <View className="flex gap-3">
                <Skeleton className="w-20 h-20 rounded" />
                <View className="flex-1">
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-20" />
                </View>
              </View>
            </CardContent>
          </Card>
        ))}
      </View>
    )
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {favorites.length === 0 ? (
        <View className="flex flex-col items-center justify-center py-20">
          <View className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center mb-4">
            <Heart size={48} color="#d1d5db" />
          </View>
          <Text className="text-lg font-medium text-gray-800">暂无收藏</Text>
          <Text className="text-sm text-gray-500 mt-2">快去收藏喜欢的商品吧</Text>
          <Button
            className="mt-6"
            onClick={() => Taro.switchTab({ url: '/pages/index/index' })}
          >
            去逛逛
          </Button>
        </View>
      ) : (
        <View className="p-4 space-y-3">
          {favorites.map((item) => (
            <Card key={item.id} onClick={() => goToDetail(item.product.id)}>
              <CardContent className="p-4">
                <View className="flex gap-3">
                  <View className="w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                    {item.product.images?.[0] ? (
                      <Image
                        src={item.product.images[0]}
                        className="w-full h-full"
                        mode="aspectFill"
                      />
                    ) : (
                      <View className="w-full h-full flex items-center justify-center">
                        <Package size={32} color="#d1d5db" />
                      </View>
                    )}
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm line-clamp-2">{item.product.name}</Text>
                    <View className="flex items-center gap-2 mt-1">
                      {item.product.category && (
                        <Badge variant="outline" className="text-xs">
                          {item.product.category}
                        </Badge>
                      )}
                      {item.product.stock <= 0 && (
                        <Badge className="bg-gray-400 text-xs">已售罄</Badge>
                      )}
                    </View>
                    <View className="flex items-center justify-between mt-2">
                      <Text className="text-lg font-bold text-red-600">
                        ¥{item.product.price}
                      </Text>
                      <View className="flex gap-2">
                        <View
                          className="p-2 bg-gray-100 rounded-full"
                          onClick={() => removeFavorite(item.product.id)}
                        >
                          <Trash2 size={16} color="#6b7280" />
                        </View>
                        <Button
                          size="sm"
                          onClick={(e) => addToCart(item, e)}
                          disabled={item.product.stock <= 0}
                        >
                          加入购物车
                        </Button>
                      </View>
                    </View>
                  </View>
                </View>
              </CardContent>
            </Card>
          ))}
        </View>
      )}
    </View>
  )
}
