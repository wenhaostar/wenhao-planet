import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { MapPin, Plus, Trash2 } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Network } from '@/network'

interface Address {
  id: string
  receiver_name: string
  phone: string
  province: string
  city: string
  district: string
  detail_address: string
  is_default: boolean
}

export default function AddressPage() {
  const [addresses, setAddresses] = useState<Address[]>([])
  const [loading, setLoading] = useState(true)
  const [selectMode, setSelectMode] = useState(false)

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params
    setSelectMode(params?.select === 'true')
    loadAddresses()
  }, [])

  const loadAddresses = async () => {
    try {
      setLoading(true)
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      const res = await Network.request({
        url: '/api/addresses',
        method: 'GET',
        data: { user_id: userId }
      })
      console.log('地址列表响应:', res.data)
      if (res.data?.data) {
        setAddresses(res.data.data)
      }
    } catch (error) {
      console.error('加载地址失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const selectAddress = (address: Address) => {
    if (selectMode) {
      Taro.setStorageSync('selectedAddress', address)
      Taro.navigateBack()
    }
  }

  const setDefault = async (address: Address) => {
    try {
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      await Network.request({
        url: `/api/addresses/${address.id}/default`,
        method: 'PUT',
        data: { user_id: userId }
      })
      Taro.showToast({ title: '设置成功', icon: 'success' })
      loadAddresses()
    } catch (error) {
      console.error('设置默认地址失败:', error)
      Taro.showToast({ title: '设置失败', icon: 'none' })
    }
  }

  const deleteAddress = (address: Address) => {
    Taro.showModal({
      title: '提示',
      content: '是否删除该地址？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await Network.request({
              url: `/api/addresses/${address.id}`,
              method: 'DELETE'
            })
            Taro.showToast({ title: '删除成功', icon: 'success' })
            loadAddresses()
          } catch (error) {
            console.error('删除地址失败:', error)
            Taro.showToast({ title: '删除失败', icon: 'none' })
          }
        }
      }
    })
  }

  return (
    <View className="min-h-screen bg-gray-50 pb-20">
      {loading ? (
        <View className="flex flex-col items-center justify-center py-20">
          <Text className="text-gray-500">加载中...</Text>
        </View>
      ) : addresses.length === 0 ? (
        <View className="flex flex-col items-center justify-center py-20">
          <MapPin size={64} color="#d1d5db" />
          <Text className="block text-gray-500 mt-4">暂无地址</Text>
        </View>
      ) : (
        <View className="p-4 space-y-3">
          {addresses.map((address) => (
            <Card
              key={address.id}
              onClick={() => selectAddress(address)}
            >
              <CardContent className="p-4">
                <View className="flex items-start justify-between">
                  <View className="flex-1">
                    <View className="flex items-center gap-2 mb-2">
                      <Text className="font-semibold">{address.receiver_name}</Text>
                      <Text className="text-gray-600">{address.phone}</Text>
                      {address.is_default && (
                        <Badge>默认</Badge>
                      )}
                    </View>
                    <Text className="text-sm text-gray-600">
                      {address.province} {address.city} {address.district} {address.detail_address}
                    </Text>
                  </View>
                </View>

                <View className="flex items-center justify-end gap-4 mt-3 pt-3 border-t border-gray-100">
                  {!address.is_default && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDefault(address)}
                    >
                      设为默认
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteAddress(address)}
                  >
                    <Trash2 size={16} color="#6b7280" />
                  </Button>
                </View>
              </CardContent>
            </Card>
          ))}
        </View>
      )}

      {/* 新增按钮 */}
      <View
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: '#fff',
          borderTop: '1px solid #e5e7eb',
          padding: '12px 16px',
          zIndex: 50
        }}
      >
        <Button className="w-full" onClick={() => Taro.showToast({ title: '新增地址功能开发中', icon: 'none' })}>
          <Plus size={20} color="#fff" className="mr-2" />
          新增地址
        </Button>
      </View>
    </View>
  )
}
