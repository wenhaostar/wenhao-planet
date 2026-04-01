import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { MapPin, Plus } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogFooter } from '@/components/ui/dialog'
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
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingAddress, setEditingAddress] = useState<Address | null>(null)
  const [formData, setFormData] = useState({
    receiver_name: '',
    phone: '',
    province: '',
    city: '',
    district: '',
    detail_address: '',
    is_default: false
  })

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

  const openAddDialog = () => {
    setEditingAddress(null)
    setFormData({
      receiver_name: '',
      phone: '',
      province: '',
      city: '',
      district: '',
      detail_address: '',
      is_default: false
    })
    setDialogOpen(true)
  }

  const openEditDialog = (address: Address) => {
    setEditingAddress(address)
    setFormData({
      receiver_name: address.receiver_name,
      phone: address.phone,
      province: address.province,
      city: address.city,
      district: address.district,
      detail_address: address.detail_address,
      is_default: address.is_default
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    // 验证表单
    if (!formData.receiver_name.trim()) {
      Taro.showToast({ title: '请输入收货人姓名', icon: 'none' })
      return
    }
    if (!/^1[3-9]\d{9}$/.test(formData.phone)) {
      Taro.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }
    if (!formData.province || !formData.city || !formData.district) {
      Taro.showToast({ title: '请选择省市区', icon: 'none' })
      return
    }
    if (!formData.detail_address.trim()) {
      Taro.showToast({ title: '请输入详细地址', icon: 'none' })
      return
    }

    try {
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      const data = {
        ...formData,
        user_id: userId
      }

      if (editingAddress) {
        // 更新地址
        await Network.request({
          url: `/api/addresses/${editingAddress.id}`,
          method: 'PUT',
          data
        })
        Taro.showToast({ title: '修改成功', icon: 'success' })
      } else {
        // 新增地址
        await Network.request({
          url: '/api/addresses',
          method: 'POST',
          data
        })
        Taro.showToast({ title: '添加成功', icon: 'success' })
      }

      setDialogOpen(false)
      loadAddresses()
    } catch (error) {
      console.error('保存地址失败:', error)
      Taro.showToast({ title: '保存失败', icon: 'none' })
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

                <View className="flex items-center justify-end gap-3 mt-3 pt-3 border-t border-gray-100">
                  {!address.is_default && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        setDefault(address)
                      }}
                    >
                      设为默认
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      openEditDialog(address)
                    }}
                  >
                    编辑
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteAddress(address)
                    }}
                  >
                    删除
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
        <Button className="w-full" onClick={openAddDialog}>
          <Plus size={20} color="#fff" className="mr-2" />
          新增地址
        </Button>
      </View>

      {/* 地址表单弹窗 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <Text className="text-lg font-bold">{editingAddress ? '编辑地址' : '新增地址'}</Text>
          </DialogHeader>

          <View className="space-y-4 py-4">
            <View>
              <Text className="block text-sm font-semibold mb-2">收货人</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  placeholder="请输入收货人姓名"
                  value={formData.receiver_name}
                  onInput={(e) => setFormData({ ...formData, receiver_name: e.detail.value })}
                />
              </View>
            </View>

            <View>
              <Text className="block text-sm font-semibold mb-2">联系电话</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  type="number"
                  placeholder="请输入手机号"
                  value={formData.phone}
                  onInput={(e) => setFormData({ ...formData, phone: e.detail.value })}
                />
              </View>
            </View>

            <View>
              <Text className="block text-sm font-semibold mb-2">省市区</Text>
              <View className="flex gap-2">
                <View className="flex-1 bg-gray-50 rounded-lg px-4 py-3">
                  <Input
                    className="bg-transparent w-full"
                    placeholder="省"
                    value={formData.province}
                    onInput={(e) => setFormData({ ...formData, province: e.detail.value })}
                  />
                </View>
                <View className="flex-1 bg-gray-50 rounded-lg px-4 py-3">
                  <Input
                    className="bg-transparent w-full"
                    placeholder="市"
                    value={formData.city}
                    onInput={(e) => setFormData({ ...formData, city: e.detail.value })}
                  />
                </View>
                <View className="flex-1 bg-gray-50 rounded-lg px-4 py-3">
                  <Input
                    className="bg-transparent w-full"
                    placeholder="区"
                    value={formData.district}
                    onInput={(e) => setFormData({ ...formData, district: e.detail.value })}
                  />
                </View>
              </View>
            </View>

            <View>
              <Text className="block text-sm font-semibold mb-2">详细地址</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  placeholder="请输入详细地址"
                  value={formData.detail_address}
                  onInput={(e) => setFormData({ ...formData, detail_address: e.detail.value })}
                />
              </View>
            </View>

            <View className="flex items-center gap-2">
              <View
                className={`w-5 h-5 rounded border ${formData.is_default ? 'bg-red-600 border-red-600' : 'border-gray-300'}`}
                onClick={() => setFormData({ ...formData, is_default: !formData.is_default })}
              />
              <Text className="text-sm text-gray-600">设为默认地址</Text>
            </View>
          </View>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={handleSave}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </View>
  )
}
