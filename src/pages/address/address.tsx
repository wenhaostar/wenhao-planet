import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { MapPin, Plus, RefreshCw, Check, Pencil, Trash2, Phone, FileText } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogFooter } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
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
  const [refreshing, setRefreshing] = useState(false)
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
        // 将默认地址排在最前面
        const sorted = res.data.data.sort((_: Address, b: Address) => {
          return b.is_default ? 1 : -1
        })
        setAddresses(sorted)
      }
    } catch (error) {
      console.error('加载地址失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const onRefresh = async () => {
    setRefreshing(true)
    await loadAddresses()
    Taro.showToast({ title: '刷新成功', icon: 'success' })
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
      is_default: addresses.length === 0 // 如果是第一个地址，默认勾选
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
        await Network.request({
          url: `/api/addresses/${editingAddress.id}`,
          method: 'PUT',
          data
        })
        Taro.showToast({ title: '修改成功', icon: 'success' })
      } else {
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
      title: '确认删除',
      content: '确定要删除该地址吗？',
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

  const renderSkeleton = () => (
    <View className="p-4 space-y-3">
      {[1, 2, 3].map(i => (
        <Card key={i}>
          <CardContent className="p-4">
            <Skeleton className="h-4 w-48 mb-2" />
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-32 mt-2" />
          </CardContent>
        </Card>
      ))}
    </View>
  )

  return (
    <View className="min-h-screen bg-gray-50 pb-24">
      {/* 顶部标题栏 */}
      <View className="bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-4 sticky top-0 z-10">
        <View className="flex items-center justify-between">
          <Text className="text-lg font-bold text-white">
            {selectMode ? '选择收货地址' : '地址管理'}
          </Text>
          <View onClick={onRefresh}>
            <RefreshCw size={20} color="#fff" className={refreshing ? 'animate-spin' : ''} />
          </View>
        </View>
      </View>

      {/* 地址数量统计 */}
      <View className="bg-white px-4 py-3 border-b border-gray-100">
        <View className="flex items-center justify-between">
          <View className="flex items-center gap-2">
            <FileText size={16} color="#6b7280" />
            <Text className="text-sm text-gray-600">我的地址</Text>
          </View>
          <Text className="text-sm text-gray-500">{addresses.length} 个地址</Text>
        </View>
      </View>

      {loading && !refreshing ? renderSkeleton() : addresses.length === 0 ? (
        <View className="flex flex-col items-center justify-center py-20">
          <View className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <MapPin size={40} color="#d1d5db" />
          </View>
          <Text className="block text-gray-500 mb-4">还没有收货地址</Text>
          <Button onClick={openAddDialog}>
            <Plus size={18} color="#fff" className="mr-2" />
            添加地址
          </Button>
        </View>
      ) : (
        <View className="p-4 space-y-3">
          {addresses.map((address) => (
            <Card
              key={address.id}
              className={`overflow-hidden ${address.is_default ? 'border-2 border-red-300' : ''}`}
              onClick={() => selectAddress(address)}
            >
              <CardContent className="p-4">
                {/* 默认标签 */}
                {address.is_default && (
                  <View className="absolute top-0 right-0 bg-red-600 px-3 py-1 rounded-bl-lg rounded-tr-lg">
                    <Text className="text-white text-xs font-medium">默认</Text>
                  </View>
                )}
                
                {/* 地址信息 */}
                <View className="flex items-start gap-3 mb-3">
                  <View className="w-10 h-10 bg-red-50 rounded-full flex items-center justify-center flex-shrink-0">
                    <MapPin size={20} color="#dc2626" />
                  </View>
                  <View className="flex-1">
                    <View className="flex items-center gap-3 mb-2">
                      <Text className="text-lg font-semibold text-gray-800">{address.receiver_name}</Text>
                      <View className="flex items-center gap-1">
                        <Phone size={12} color="#6b7280" />
                        <Text className="text-gray-600">{address.phone}</Text>
                      </View>
                    </View>
                    <Text className="text-sm text-gray-600 leading-relaxed">
                      {address.province} {address.city} {address.district}
                    </Text>
                    <Text className="text-sm text-gray-500 mt-1">
                      {address.detail_address}
                    </Text>
                  </View>
                </View>

                {/* 操作按钮 */}
                <View className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <View className="flex items-center gap-4">
                    {!address.is_default && (
                      <View
                        className="flex items-center gap-1 text-gray-500"
                        onClick={(e) => {
                          e.stopPropagation()
                          setDefault(address)
                        }}
                      >
                        <View className="w-5 h-5 rounded-full border-2 border-gray-300 flex items-center justify-center">
                          <Check size={12} color="transparent" />
                        </View>
                        <Text className="text-sm">设为默认</Text>
                      </View>
                    )}
                    {address.is_default && (
                      <View className="flex items-center gap-1 text-red-600">
                        <View className="w-5 h-5 rounded-full border-2 border-red-600 bg-red-600 flex items-center justify-center">
                          <Check size={12} color="#fff" />
                        </View>
                        <Text className="text-sm">默认地址</Text>
                      </View>
                    )}
                  </View>
                  <View className="flex items-center gap-2">
                    <View
                      className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"
                      onClick={(e) => {
                        e.stopPropagation()
                        openEditDialog(address)
                      }}
                    >
                      <Pencil size={16} color="#6b7280" />
                    </View>
                    <View
                      className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center"
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteAddress(address)
                      }}
                    >
                      <Trash2 size={16} color="#ef4444" />
                    </View>
                  </View>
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
        <Button className="w-full bg-gradient-to-r from-red-600 to-red-500" size="lg" onClick={openAddDialog}>
          <Plus size={20} color="#fff" className="mr-2" />
          新增收货地址
        </Button>
      </View>

      {/* 地址表单弹窗 */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <View className="flex items-center gap-2">
              <MapPin size={20} color="#dc2626" />
              <Text className="text-lg font-bold">{editingAddress ? '编辑地址' : '新增地址'}</Text>
            </View>
          </DialogHeader>

          <View className="space-y-4 py-4">
            {/* 收货人 */}
            <View>
              <Text className="block text-sm font-semibold mb-2 text-gray-700">收货人</Text>
              <View className="bg-gray-50 rounded-xl px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  placeholder="请输入收货人姓名"
                  value={formData.receiver_name}
                  onInput={(e) => setFormData({ ...formData, receiver_name: e.detail.value })}
                />
              </View>
            </View>

            {/* 联系电话 */}
            <View>
              <Text className="block text-sm font-semibold mb-2 text-gray-700">联系电话</Text>
              <View className="bg-gray-50 rounded-xl px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  type="number"
                  placeholder="请输入手机号"
                  maxlength={11}
                  value={formData.phone}
                  onInput={(e) => setFormData({ ...formData, phone: e.detail.value })}
                />
              </View>
            </View>

            {/* 省市区 */}
            <View>
              <Text className="block text-sm font-semibold mb-2 text-gray-700">省市区</Text>
              <View className="grid grid-cols-3 gap-2">
                <View className="bg-gray-50 rounded-xl px-3 py-3">
                  <Input
                    className="bg-transparent w-full text-center text-sm"
                    placeholder="省"
                    value={formData.province}
                    onInput={(e) => setFormData({ ...formData, province: e.detail.value })}
                  />
                </View>
                <View className="bg-gray-50 rounded-xl px-3 py-3">
                  <Input
                    className="bg-transparent w-full text-center text-sm"
                    placeholder="市"
                    value={formData.city}
                    onInput={(e) => setFormData({ ...formData, city: e.detail.value })}
                  />
                </View>
                <View className="bg-gray-50 rounded-xl px-3 py-3">
                  <Input
                    className="bg-transparent w-full text-center text-sm"
                    placeholder="区"
                    value={formData.district}
                    onInput={(e) => setFormData({ ...formData, district: e.detail.value })}
                  />
                </View>
              </View>
            </View>

            {/* 详细地址 */}
            <View>
              <Text className="block text-sm font-semibold mb-2 text-gray-700">详细地址</Text>
              <View className="bg-gray-50 rounded-xl px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  placeholder="请输入详细地址（街道、楼栋、门牌号等）"
                  value={formData.detail_address}
                  onInput={(e) => setFormData({ ...formData, detail_address: e.detail.value })}
                />
              </View>
            </View>

            {/* 默认地址开关 */}
            <View className="flex items-center justify-between py-2">
              <View>
                <Text className="text-sm font-semibold text-gray-700">设为默认地址</Text>
                <Text className="text-xs text-gray-500 mt-1">下单时自动使用该地址</Text>
              </View>
              <View
                className={`w-12 h-7 rounded-full p-1 transition-all ${
                  formData.is_default ? 'bg-red-600' : 'bg-gray-300'
                }`}
                onClick={() => setFormData({ ...formData, is_default: !formData.is_default })}
              >
                <View
                  className={`w-5 h-5 rounded-full bg-white shadow transition-all ${
                    formData.is_default ? 'translate-x-5' : ''
                  }`}
                />
              </View>
            </View>
          </View>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              取消
            </Button>
            <Button className="bg-gradient-to-r from-red-600 to-red-500" onClick={handleSave}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </View>
  )
}
