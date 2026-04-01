import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { User, MapPin, ClipboardList, ChevronRight, Camera, Wallet, Ticket } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogFooter } from '@/components/ui/dialog'
import { Network } from '@/network'

interface UserInfo {
  nickname: string
  avatar: string
  phone?: string
}

interface OrderStats {
  pending: number
  paid: number
  completed: number
}

interface Balance {
  balance: string
}

export default function Profile() {
  const [userInfo, setUserInfo] = useState<UserInfo>({
    nickname: '用户',
    avatar: ''
  })
  const [orderStats, setOrderStats] = useState<OrderStats>({
    pending: 0,
    paid: 0,
    completed: 0
  })
  const [balance, setBalance] = useState<Balance | null>(null)
  const [couponCount, setCouponCount] = useState(0)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editForm, setEditForm] = useState({
    nickname: '',
    avatar: ''
  })
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    initUser()
    loadOrderStats()
    loadBalance()
    loadCouponCount()
  }, [])

  const initUser = async () => {
    let userId = Taro.getStorageSync('userId')
    
    if (!userId) {
      // 新用户注册
      userId = `user_${Date.now()}`
      Taro.setStorageSync('userId', userId)
      
      const defaultInfo = {
        nickname: '新用户',
        avatar: ''
      }
      Taro.setStorageSync('userInfo', defaultInfo)
      setUserInfo(defaultInfo)
      setEditForm(defaultInfo)
      
      // 发放新用户优惠券
      await grantNewUserCoupon(userId)
    } else {
      const savedUserInfo = Taro.getStorageSync('userInfo')
      if (savedUserInfo) {
        setUserInfo(savedUserInfo)
        setEditForm({
          nickname: savedUserInfo.nickname,
          avatar: savedUserInfo.avatar || ''
        })
      }
    }
  }

  const grantNewUserCoupon = async (userId: string) => {
    try {
      await Network.request({
        url: '/api/coupons/new-user',
        method: 'POST',
        data: { user_id: userId }
      })
      console.log('新用户优惠券发放成功')
    } catch (error) {
      console.error('发放新用户优惠券失败:', error)
    }
  }

  const loadOrderStats = async () => {
    try {
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      const res = await Network.request({
        url: '/api/orders',
        method: 'GET',
        data: { user_id: userId }
      })
      
      if (res.data?.data) {
        const orders = res.data.data
        const stats = {
          pending: orders.filter((o: any) => o.status === 'pending').length,
          paid: orders.filter((o: any) => o.status === 'paid').length,
          completed: orders.filter((o: any) => o.status === 'completed').length
        }
        setOrderStats(stats)
      }
    } catch (error) {
      console.error('加载订单统计失败:', error)
    }
  }

  const loadBalance = async () => {
    try {
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      const res = await Network.request({
        url: '/api/balance',
        method: 'GET',
        data: { user_id: userId }
      })
      console.log('余额响应:', res.data)
      if (res.data?.data) {
        setBalance(res.data.data)
      }
    } catch (error) {
      console.error('加载余额失败:', error)
    }
  }

  const loadCouponCount = async () => {
    try {
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      const res = await Network.request({
        url: '/api/coupons',
        method: 'GET',
        data: { user_id: userId }
      })
      console.log('优惠券响应:', res.data)
      if (res.data?.data) {
        setCouponCount(res.data.data.length)
      }
    } catch (error) {
      console.error('加载优惠券失败:', error)
    }
  }

  const openEditDialog = () => {
    setEditForm({
      nickname: userInfo.nickname,
      avatar: userInfo.avatar || ''
    })
    setEditDialogOpen(true)
  }

  const chooseAvatar = async () => {
    try {
      const result = await Taro.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera']
      })

      const tempFilePath = result.tempFilePaths[0]
      setUploading(true)

      const uploadRes = await Network.uploadFile({
        url: '/api/upload/image',
        filePath: tempFilePath,
        name: 'file'
      })

      const data = typeof uploadRes.data === 'string' ? JSON.parse(uploadRes.data) : uploadRes.data
      if (data.code === 200 && data.data?.url) {
        setEditForm({ ...editForm, avatar: data.data.url })
        Taro.showToast({ title: '上传成功', icon: 'success' })
      }
    } catch (error: any) {
      console.error('上传头像失败:', error)
      Taro.showToast({ title: '上传失败', icon: 'none' })
    } finally {
      setUploading(false)
    }
  }

  const saveUserInfo = () => {
    if (!editForm.nickname.trim()) {
      Taro.showToast({ title: '请输入昵称', icon: 'none' })
      return
    }

    const newUserInfo = {
      ...userInfo,
      nickname: editForm.nickname.trim(),
      avatar: editForm.avatar
    }

    Taro.setStorageSync('userInfo', newUserInfo)
    setUserInfo(newUserInfo)
    setEditDialogOpen(false)
    Taro.showToast({ title: '保存成功', icon: 'success' })
  }

  const goToOrders = (status?: string) => {
    if (status) {
      Taro.navigateTo({
        url: `/pages/orders/orders?status=${status}`
      })
    } else {
      Taro.switchTab({ url: '/pages/orders/orders' })
    }
  }

  const goToAddress = () => {
    Taro.navigateTo({
      url: '/pages/address/address'
    })
  }

  const goToRecharge = () => {
    Taro.navigateTo({
      url: '/pages/recharge/recharge'
    })
  }

  const goToCoupons = () => {
    Taro.navigateTo({
      url: '/pages/coupons/coupons'
    })
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 用户信息卡片 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View className="flex items-center gap-4">
            <View className="relative">
              {userInfo.avatar ? (
                <Image
                  src={userInfo.avatar}
                  className="w-16 h-16 rounded-full"
                  mode="aspectFill"
                />
              ) : (
                <View className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center">
                  <User size={32} color="#9ca3af" />
                </View>
              )}
            </View>
            <View className="flex-1">
              <Text className="text-lg font-semibold">{userInfo.nickname}</Text>
              <Text className="text-sm text-gray-500 mt-1">
                ID: {Taro.getStorageSync('userId')?.slice(-8) || '未登录'}
              </Text>
            </View>
            <Button variant="outline" size="sm" onClick={openEditDialog}>
              编辑
            </Button>
          </View>
        </CardContent>
      </Card>

      {/* 资产卡片 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View className="flex justify-around">
            <View className="flex flex-col items-center" onClick={goToRecharge}>
              <Wallet size={24} color="#dc2626" />
              <Text className="text-lg font-bold mt-1">¥{balance?.balance || '0.00'}</Text>
              <Text className="text-xs text-gray-500">余额</Text>
            </View>
            
            <View className="w-px bg-gray-200" />
            
            <View className="flex flex-col items-center" onClick={goToCoupons}>
              <View className="relative">
                <Ticket size={24} color="#dc2626" />
                {couponCount > 0 && (
                  <View className="absolute -top-1 -right-1 bg-red-600 rounded-full w-4 h-4 flex items-center justify-center">
                    <Text className="text-xs text-white">{couponCount}</Text>
                  </View>
                )}
              </View>
              <Text className="text-lg font-bold mt-1">{couponCount}</Text>
              <Text className="text-xs text-gray-500">优惠券</Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 订单统计 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View className="flex items-center justify-between mb-3">
            <Text className="font-semibold">我的订单</Text>
            <View className="flex items-center" onClick={() => goToOrders()}>
              <Text className="text-sm text-gray-500">全部订单</Text>
              <ChevronRight size={16} color="#9ca3af" />
            </View>
          </View>
          
          <View className="flex justify-around py-2">
            <View 
              className="flex flex-col items-center"
              onClick={() => goToOrders('pending')}
            >
              <View className="relative">
                <ClipboardList size={24} color="#f59e0b" />
                {orderStats.pending > 0 && (
                  <View className="absolute -top-1 -right-1 bg-red-600 rounded-full w-4 h-4 flex items-center justify-center">
                    <Text className="text-xs text-white">{orderStats.pending}</Text>
                  </View>
                )}
              </View>
              <Text className="text-xs text-gray-600 mt-1">待支付</Text>
            </View>
            
            <View 
              className="flex flex-col items-center"
              onClick={() => goToOrders('paid')}
            >
              <View className="relative">
                <ClipboardList size={24} color="#3b82f6" />
                {orderStats.paid > 0 && (
                  <View className="absolute -top-1 -right-1 bg-red-600 rounded-full w-4 h-4 flex items-center justify-center">
                    <Text className="text-xs text-white">{orderStats.paid}</Text>
                  </View>
                )}
              </View>
              <Text className="text-xs text-gray-600 mt-1">已支付</Text>
            </View>
            
            <View 
              className="flex flex-col items-center"
              onClick={() => goToOrders('completed')}
            >
              <ClipboardList size={24} color="#22c55e" />
              <Text className="text-xs text-gray-600 mt-1">已完成</Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 功能菜单 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-0">
          <View
            className="flex items-center justify-between p-4 border-b border-gray-100"
            onClick={goToRecharge}
          >
            <View className="flex items-center gap-3">
              <Wallet size={20} color="#dc2626" />
              <Text>充值中心</Text>
            </View>
            <ChevronRight size={20} color="#9ca3af" />
          </View>

          <View
            className="flex items-center justify-between p-4 border-b border-gray-100"
            onClick={goToCoupons}
          >
            <View className="flex items-center gap-3">
              <Ticket size={20} color="#dc2626" />
              <Text>优惠券</Text>
            </View>
            <ChevronRight size={20} color="#9ca3af" />
          </View>
          
          <View
            className="flex items-center justify-between p-4 border-b border-gray-100"
            onClick={goToAddress}
          >
            <View className="flex items-center gap-3">
              <MapPin size={20} color="#dc2626" />
              <Text>收货地址</Text>
            </View>
            <ChevronRight size={20} color="#9ca3af" />
          </View>
          
          <View
            className="flex items-center justify-between p-4"
            onClick={() => goToOrders()}
          >
            <View className="flex items-center gap-3">
              <ClipboardList size={20} color="#dc2626" />
              <Text>历史订单</Text>
            </View>
            <ChevronRight size={20} color="#9ca3af" />
          </View>
        </CardContent>
      </Card>

      {/* 编辑个人信息弹窗 */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <Text className="text-lg font-bold">编辑个人信息</Text>
          </DialogHeader>

          <View className="space-y-4 py-4">
            {/* 头像 */}
            <View className="flex flex-col items-center">
              <View 
                className="relative"
                onClick={chooseAvatar}
              >
                {editForm.avatar ? (
                  <Image
                    src={editForm.avatar}
                    className="w-20 h-20 rounded-full"
                    mode="aspectFill"
                  />
                ) : (
                  <View className="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center">
                    <User size={40} color="#9ca3af" />
                  </View>
                )}
                <View className="absolute bottom-0 right-0 bg-red-600 rounded-full p-1">
                  <Camera size={16} color="#fff" />
                </View>
              </View>
              <Text className="text-sm text-gray-500 mt-2">
                {uploading ? '上传中...' : '点击更换头像'}
              </Text>
            </View>

            {/* 昵称 */}
            <View>
              <Text className="block text-sm font-semibold mb-2">昵称</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  placeholder="请输入昵称"
                  value={editForm.nickname}
                  onInput={(e) => setEditForm({ ...editForm, nickname: e.detail.value })}
                />
              </View>
            </View>
          </View>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={saveUserInfo}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </View>
  )
}
