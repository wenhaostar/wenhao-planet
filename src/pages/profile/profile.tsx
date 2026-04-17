import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { User, ChevronRight, Wallet, Ticket, Settings, Bell, ShoppingBag, MapPin, Heart, Headphones, LogOut, Star, Crown, MessageSquare, CircleAlert } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Network } from '@/network'

interface UserInfo {
  nickname: string
  avatar: string
  phone?: string
}

interface OrderStats {
  pending: number
  paid: number
  shipped: number
  completed: number
}

interface Balance {
  balance: string
}

interface PointsData {
  points: number
  total_points: number
  member_level: number
  consecutive_days: number
}

export default function Profile() {
  const [userInfo, setUserInfo] = useState<UserInfo>({
    nickname: '用户',
    avatar: ''
  })
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [loading, setLoading] = useState(true)
  const [orderStats, setOrderStats] = useState<OrderStats>({
    pending: 0,
    paid: 0,
    shipped: 0,
    completed: 0
  })
  const [balance, setBalance] = useState<Balance | null>(null)
  const [couponCount, setCouponCount] = useState(0)
  const [unreadCount, setUnreadCount] = useState(0)
  const [pointsData, setPointsData] = useState<PointsData | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  // 页面显示时重新加载
  Taro.useDidShow(() => {
    loadData()
  })

  const loadData = async () => {
    setLoading(true)
    loadUserInfo()
    await Promise.all([
      loadOrderStats(),
      loadBalance(),
      loadCouponCount(),
      loadUnreadCount(),
      loadPointsData()
    ])
    setLoading(false)
  }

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
          shipped: orders.filter((o: any) => o.status === 'shipped').length,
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

  const loadPointsData = async () => {
    try {
      const userId = Taro.getStorageSync('userId')
      if (!userId) return
      
      const res = await Network.request({
        url: '/api/points',
        method: 'GET',
        data: { user_id: userId }
      })
      
      if (res.data?.data) {
        setPointsData(res.data.data)
      }
    } catch (error) {
      console.error('加载积分数据失败:', error)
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

  const goToAddress = () => {
    Taro.navigateTo({ url: '/pages/address/address' })
  }

  const goToPoints = () => {
    Taro.navigateTo({ url: '/pages/points/points' })
  }

  const goToFavorites = () => {
    Taro.navigateTo({ url: '/pages/favorites/favorites' })
  }

  const handleLogout = () => {
    Taro.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          Taro.removeStorageSync('isLoggedIn')
          Taro.removeStorageSync('userInfo')
          Taro.removeStorageSync('userId')
          setIsLoggedIn(false)
          setUserInfo({ nickname: '游客', avatar: '' })
          Taro.showToast({ title: '已退出登录', icon: 'success' })
        }
      }
    })
  }

  // 渲染骨架屏
  const renderSkeleton = () => (
    <View className="min-h-screen bg-gray-50">
      <View className="p-4">
        <Card className="mb-4">
          <CardContent className="p-4">
            <View className="flex items-center gap-4">
              <Skeleton className="w-16 h-16 rounded-full" />
              <View className="flex-1">
                <Skeleton className="h-5 w-24 mb-2" />
                <Skeleton className="h-4 w-16" />
              </View>
            </View>
          </CardContent>
        </Card>
        <Card className="mb-4">
          <CardContent className="p-4">
            <View className="flex justify-around">
              <View className="text-center">
                <Skeleton className="h-6 w-16 mx-auto mb-1" />
                <Skeleton className="h-4 w-10 mx-auto" />
              </View>
              <View className="text-center">
                <Skeleton className="h-6 w-16 mx-auto mb-1" />
                <Skeleton className="h-4 w-10 mx-auto" />
              </View>
            </View>
          </CardContent>
        </Card>
        <Card className="mb-4">
          <CardContent className="p-4">
            <Skeleton className="h-5 w-24 mb-4" />
            <View className="flex justify-around">
              {[1, 2, 3, 4].map(i => (
                <View key={i} className="text-center">
                  <Skeleton className="w-10 h-10 rounded-full mx-auto mb-1" />
                  <Skeleton className="h-4 w-12 mx-auto" />
                </View>
              ))}
            </View>
          </CardContent>
        </Card>
      </View>
    </View>
  )

  if (loading) {
    return renderSkeleton()
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 顶部导航 */}
      <View 
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          padding: '12px 16px',
          backgroundColor: '#f9fafb'
        }}
        className="flex items-center justify-between"
      >
        <Text className="text-lg font-semibold">我的</Text>
        <View className="flex items-center gap-3">
          <View className="relative" onClick={goToNotifications}>
            <Bell size={22} color="#6b7280" />
            {unreadCount > 0 && (
              <View className="absolute -top-1 -right-1 bg-red-600 rounded-full min-w-4 h-4 flex items-center justify-center px-1">
                <Text className="text-xs text-white">{unreadCount > 99 ? '99+' : unreadCount}</Text>
              </View>
            )}
          </View>
          <View onClick={goToSettings}>
            <Settings size={22} color="#6b7280" />
          </View>
        </View>
      </View>

      {/* 用户信息卡片 */}
      <View className="pt-12">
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
                  <View className="w-16 h-16 rounded-full bg-gradient-to-br from-red-400 to-red-600 flex items-center justify-center">
                    <User size={32} color="#fff" />
                  </View>
                )}
                {isLoggedIn && (
                  <View className="absolute bottom-0 right-0 bg-green-500 rounded-full p-1">
                    <View className="w-2 h-2 rounded-full bg-white" />
                  </View>
                )}
              </View>
              <View className="flex-1">
                <Text className="text-lg font-semibold">{userInfo.nickname}</Text>
                <Text className="text-sm text-gray-500 mt-1">
                  {isLoggedIn ? '微信用户' : '游客模式'}
                </Text>
              </View>
              {!isLoggedIn ? (
                <Button size="sm" onClick={goToLogin}>
                  登录
                </Button>
              ) : (
                <View onClick={handleLogout}>
                  <LogOut size={20} color="#9ca3af" />
                </View>
              )}
            </View>
          </CardContent>
        </Card>
      </View>

      {/* 资产卡片 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View className="flex justify-around">
            <View className="flex flex-col items-center" onClick={goToRecharge}>
              <View className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center mb-1">
                <Wallet size={20} color="#dc2626" />
              </View>
              <Text className="text-xl font-bold">¥{balance?.balance || '0.00'}</Text>
              <Text className="text-xs text-gray-500">余额</Text>
            </View>
            
            <View className="w-px bg-gray-200" />
            
            <View className="flex flex-col items-center" onClick={goToPoints}>
              <View className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center mb-1">
                <Star size={20} color="#f59e0b" />
              </View>
              <Text className="text-xl font-bold">{pointsData?.points || 0}</Text>
              <Text className="text-xs text-gray-500">积分</Text>
            </View>
            
            <View className="w-px bg-gray-200" />
            
            <View className="flex flex-col items-center" onClick={goToCoupons}>
              <View className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center mb-1 relative">
                <Ticket size={20} color="#dc2626" />
                {couponCount > 0 && (
                  <View className="absolute -top-1 -right-1 bg-red-600 rounded-full w-5 h-5 flex items-center justify-center">
                    <Text className="text-xs text-white">{couponCount > 99 ? '99+' : couponCount}</Text>
                  </View>
                )}
              </View>
              <Text className="text-xl font-bold">{couponCount}</Text>
              <Text className="text-xs text-gray-500">优惠券</Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 会员等级卡片 */}
      {pointsData && (
        <Card className="mx-4 mt-4 bg-gradient-to-r from-red-500 to-red-600" onClick={goToPoints}>
          <CardContent className="p-4">
            <View className="flex items-center justify-between">
              <View className="flex items-center gap-3">
                <View className="w-12 h-12 rounded-full bg-white bg-opacity-20 flex items-center justify-center">
                  <Crown size={24} color="#fff" />
                </View>
                <View>
                  <View className="flex items-center gap-2">
                    <Text className="text-lg font-bold text-white">
                      {['普通会员', '铜牌会员', '银牌会员', '金牌会员', '钻石会员'][pointsData.member_level]}
                    </Text>
                  </View>
                  <Text className="text-sm text-white text-opacity-80">
                    享受{[9.8, 9.5, 9.2, 9.0, 8.8][pointsData.member_level]}折优惠
                  </Text>
                </View>
              </View>
              <ChevronRight size={20} color="#fff" />
            </View>
            <View className="mt-3">
              <View className="flex items-center justify-between mb-1">
                <Text className="text-xs text-white text-opacity-80">累计积分 {pointsData.total_points}</Text>
                <Text className="text-xs text-white text-opacity-80">
                  {pointsData.member_level < 4 && `升级还需 ${[1000, 5000, 20000, 50000][pointsData.member_level] - pointsData.total_points} 积分`}
                </Text>
              </View>
              {pointsData.member_level < 4 && (
                <View className="h-2 bg-white bg-opacity-20 rounded-full overflow-hidden">
                  <View 
                    className="h-full bg-white rounded-full" 
                    style={{ 
                      width: `${Math.min(100, (pointsData.total_points / [1000, 5000, 20000, 50000][pointsData.member_level]) * 100)}%` 
                    }}
                  />
                </View>
              )}
            </View>
          </CardContent>
        </Card>
      )}

      {/* 订单统计 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View className="flex items-center justify-between mb-4">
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
                <View className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center">
                  <ShoppingBag size={22} color="#f59e0b" />
                </View>
                {orderStats.pending > 0 && (
                  <View className="absolute -top-1 -right-1 bg-red-600 rounded-full w-5 h-5 flex items-center justify-center">
                    <Text className="text-xs text-white">{orderStats.pending > 99 ? '99+' : orderStats.pending}</Text>
                  </View>
                )}
              </View>
              <Text className="text-xs text-gray-600 mt-2">待支付</Text>
            </View>
            
            <View 
              className="flex flex-col items-center"
              onClick={() => goToOrders('paid')}
            >
              <View className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                <ShoppingBag size={22} color="#3b82f6" />
              </View>
              <Text className="text-xs text-gray-600 mt-2">已支付</Text>
            </View>
            
            <View 
              className="flex flex-col items-center"
              onClick={() => goToOrders('shipped')}
            >
              <View className="relative">
                <View className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                  <ShoppingBag size={22} color="#8b5cf6" />
                </View>
                {orderStats.shipped > 0 && (
                  <View className="absolute -top-1 -right-1 bg-red-600 rounded-full w-5 h-5 flex items-center justify-center">
                    <Text className="text-xs text-white">{orderStats.shipped > 99 ? '99+' : orderStats.shipped}</Text>
                  </View>
                )}
              </View>
              <Text className="text-xs text-gray-600 mt-2">已发货</Text>
            </View>
            
            <View 
              className="flex flex-col items-center"
              onClick={() => goToOrders('completed')}
            >
              <View className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
                <ShoppingBag size={22} color="#22c55e" />
              </View>
              <Text className="text-xs text-gray-600 mt-2">已完成</Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 功能菜单 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-0">
          <View
            className="flex items-center justify-between p-4 border-b border-gray-100"
            onClick={goToAddress}
          >
            <View className="flex items-center gap-3">
              <View className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                <MapPin size={18} color="#3b82f6" />
              </View>
              <Text>收货地址</Text>
            </View>
            <ChevronRight size={18} color="#9ca3af" />
          </View>

          <View
            className="flex items-center justify-between p-4 border-b border-gray-100"
            onClick={goToFavorites}
          >
            <View className="flex items-center gap-3">
              <View className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center">
                <Heart size={18} color="#dc2626" />
              </View>
              <Text>我的收藏</Text>
            </View>
            <ChevronRight size={18} color="#9ca3af" />
          </View>

          <View
            className="flex items-center justify-between p-4 border-b border-gray-100"
            onClick={goToCoupons}
          >
            <View className="flex items-center gap-3">
              <View className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center">
                <Ticket size={18} color="#f59e0b" />
              </View>
              <Text>优惠券</Text>
            </View>
            <View className="flex items-center gap-2">
              {couponCount > 0 && (
                <Badge variant="destructive">{couponCount}张可用</Badge>
              )}
              <ChevronRight size={18} color="#9ca3af" />
            </View>
          </View>

          <View
            className="flex items-center justify-between p-4"
            onClick={goToRecharge}
          >
            <View className="flex items-center gap-3">
              <View className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                <Wallet size={18} color="#22c55e" />
              </View>
              <Text>充值中心</Text>
            </View>
            <ChevronRight size={18} color="#9ca3af" />
          </View>
        </CardContent>
      </Card>

      {/* 其他功能 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-0">
          <View
            className="flex items-center justify-between p-4 border-b border-gray-100"
            onClick={() => Taro.navigateTo({ url: '/pages/customer-service/customer-service' })}
          >
            <View className="flex items-center gap-3">
              <View className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center">
                <Headphones size={18} color="#8b5cf6" />
              </View>
              <Text>客服中心</Text>
            </View>
            <ChevronRight size={18} color="#9ca3af" />
          </View>

          <View
            className="flex items-center justify-between p-4 border-b border-gray-100"
            onClick={() => Taro.navigateTo({ url: '/pages/suggestions/suggestions' })}
          >
            <View className="flex items-center gap-3">
              <View className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center">
                <MessageSquare size={18} color="#f59e0b" />
              </View>
              <Text>意见栏</Text>
            </View>
            <ChevronRight size={18} color="#9ca3af" />
          </View>

          <View
            className="flex items-center justify-between p-4 border-b border-gray-100"
            onClick={() => Taro.navigateTo({ url: '/pages/complaint/index' })}
          >
            <View className="flex items-center gap-3">
              <View className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center">
                <CircleAlert size={18} color="#ef4444" />
              </View>
              <Text>投诉与建议</Text>
            </View>
            <ChevronRight size={18} color="#9ca3af" />
          </View>

          <View
            className="flex items-center justify-between p-4"
            onClick={goToSettings}
          >
            <View className="flex items-center gap-3">
              <View className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center">
                <Settings size={18} color="#6b7280" />
              </View>
              <Text>设置</Text>
            </View>
            <ChevronRight size={18} color="#9ca3af" />
          </View>
        </CardContent>
      </Card>

      {/* 登录提示 */}
      {!isLoggedIn && (
        <Card className="mx-4 mt-4 mb-4 border-2 border-red-200 bg-red-50">
          <CardContent className="p-4">
            <View className="flex items-center justify-between">
              <View className="flex-1" style={{ marginRight: '8px' }}>
                <Text className="font-semibold text-red-600">登录领取优惠券</Text>
                <Text className="text-sm text-gray-600 mt-1">新用户登录即送3元无门槛优惠券</Text>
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
