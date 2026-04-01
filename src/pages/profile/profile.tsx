import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { User, ChevronRight, Wallet, Ticket, Settings, Bell } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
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
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [orderStats, setOrderStats] = useState<OrderStats>({
    pending: 0,
    paid: 0,
    completed: 0
  })
  const [balance, setBalance] = useState<Balance | null>(null)
  const [couponCount, setCouponCount] = useState(0)
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    loadUserInfo()
    loadOrderStats()
    loadBalance()
    loadCouponCount()
    loadUnreadCount()
  }, [])

  // 页面显示时重新加载
  Taro.useDidShow(() => {
    loadUserInfo()
    loadBalance()
    loadCouponCount()
    loadUnreadCount()
  })

  const loadUserInfo = () => {
    const loggedIn = Taro.getStorageSync('isLoggedIn')
    setIsLoggedIn(loggedIn)

    const savedUserInfo = Taro.getStorageSync('userInfo')
    if (savedUserInfo) {
      setUserInfo(savedUserInfo)
    } else {
      // 游客模式
      let userId = Taro.getStorageSync('userId')
      if (!userId) {
        userId = `guest_${Date.now()}`
        Taro.setStorageSync('userId', userId)
      }
      
      const defaultInfo = {
        nickname: '游客',
        avatar: ''
      }
      Taro.setStorageSync('userInfo', defaultInfo)
      setUserInfo(defaultInfo)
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
      const userId = Taro.getStorageSync('userId')
      if (!userId) return
      
      const res = await Network.request({
        url: '/api/balance',
        method: 'GET',
        data: { user_id: userId }
      })
      
      if (res.data?.data) {
        setBalance(res.data.data)
      }
    } catch (error) {
      console.error('加载余额失败:', error)
    }
  }

  const loadCouponCount = async () => {
    try {
      const userId = Taro.getStorageSync('userId')
      if (!userId) return
      
      const res = await Network.request({
        url: '/api/coupons',
        method: 'GET',
        data: { user_id: userId }
      })
      
      if (res.data?.data) {
        setCouponCount(res.data.data.length)
      }
    } catch (error) {
      console.error('加载优惠券失败:', error)
    }
  }

  const loadUnreadCount = async () => {
    try {
      const userId = Taro.getStorageSync('userId')
      if (!userId) return
      
      const res = await Network.request({
        url: '/api/notifications/unread-count',
        method: 'GET',
        data: { user_id: userId }
      })
      
      if (res.data?.code === 200) {
        setUnreadCount(res.data.data.count)
      }
    } catch (error) {
      console.error('加载未读数量失败:', error)
    }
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

  const goToRecharge = () => {
    if (!isLoggedIn) {
      Taro.showModal({
        title: '提示',
        content: '请先登录后再充值',
        success: (res) => {
          if (res.confirm) {
            Taro.navigateTo({ url: '/pages/login/login' })
          }
        }
      })
      return
    }
    Taro.navigateTo({ url: '/pages/recharge/recharge' })
  }

  const goToCoupons = () => {
    Taro.navigateTo({ url: '/pages/coupons/coupons' })
  }

  const goToLogin = () => {
    Taro.navigateTo({ url: '/pages/login/login' })
  }

  const goToSettings = () => {
    Taro.navigateTo({ url: '/pages/settings/settings' })
  }

  const goToNotifications = () => {
    Taro.navigateTo({ url: '/pages/notifications/notifications' })
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 顶部设置和通知按钮 */}
      <View className="fixed top-0 right-0 z-50 flex items-center gap-2 p-3">
        <View className="relative" onClick={goToNotifications}>
          <Bell size={24} color="#6b7280" />
          {unreadCount > 0 && (
            <View className="absolute -top-1 -right-1 bg-red-600 rounded-full min-w-4 h-4 flex items-center justify-center px-1">
              <Text className="text-xs text-white">{unreadCount > 99 ? '99+' : unreadCount}</Text>
            </View>
          )}
        </View>
        <View onClick={goToSettings}>
          <Settings size={24} color="#6b7280" />
        </View>
      </View>
      {/* 顶部设置按钮 */}
      <View
        style={{
          position: 'fixed',
          top: 0,
          right: 0,
          zIndex: 100,
          padding: '12px 16px',
        }}
        onClick={goToSettings}
      >
        <Settings size={24} color="#6b7280" />
      </View>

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
                {isLoggedIn ? '已登录' : '游客模式'}
              </Text>
            </View>
            {!isLoggedIn && (
              <View onClick={goToLogin}>
                <Text className="text-sm text-red-600">去登录</Text>
              </View>
            )}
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
                <View className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center">
                  <Text className="text-orange-500 text-xs">待</Text>
                </View>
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
              <View className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center">
                <Text className="text-blue-500 text-xs">已</Text>
              </View>
              <Text className="text-xs text-gray-600 mt-1">已支付</Text>
            </View>
            
            <View 
              className="flex flex-col items-center"
              onClick={() => goToOrders('completed')}
            >
              <View className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center">
                <Text className="text-green-500 text-xs">完</Text>
              </View>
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
            className="flex items-center justify-between p-4"
            onClick={goToCoupons}
          >
            <View className="flex items-center gap-3">
              <Ticket size={20} color="#dc2626" />
              <Text>优惠券</Text>
            </View>
            <ChevronRight size={20} color="#9ca3af" />
          </View>
        </CardContent>
      </Card>

      {/* 登录提示 */}
      {!isLoggedIn && (
        <Card className="mx-4 mt-4 border-2 border-red-200">
          <CardContent className="p-4">
            <View className="flex items-center justify-between">
              <View>
                <Text className="font-semibold">登录领取优惠券</Text>
                <Text className="text-sm text-gray-500 mt-1">新用户登录即送3元无门槛优惠券</Text>
              </View>
              <Button size="sm" onClick={goToLogin}>
                立即登录
              </Button>
            </View>
          </CardContent>
        </Card>
      )}
    </View>
  )
}
