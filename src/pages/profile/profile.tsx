import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { User, ChevronRight, Ticket, Settings, Bell, MapPin, Heart, LogOut, Star, Crown, Calendar, Gift } from 'lucide-react-taro'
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
  signed_today?: boolean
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

  const handleSignIn = async () => {
    if (!isLoggedIn) {
      Taro.showToast({ title: '请先登录', icon: 'none' })
      return
    }
    
    try {
      const userId = Taro.getStorageSync('userId')
      const res = await Network.request({
        url: '/api/points/sign',
        method: 'POST',
        data: { user_id: userId }
      })
      
      if (res.data?.code === 200) {
        Taro.showToast({ title: '签到成功，获得1积分', icon: 'success' })
        loadPointsData()
      } else {
        Taro.showToast({ title: res.data?.msg || '签到失败', icon: 'none' })
      }
    } catch (error) {
      console.error('签到失败:', error)
      Taro.showToast({ title: '签到失败', icon: 'none' })
    }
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
      </View>
    </View>
  )

  if (loading) {
    return renderSkeleton()
  }

  const memberLevels = ['普通会员', '铜牌会员', '银牌会员', '金牌会员', '钻石会员']
  const memberDiscounts = [9.8, 9.5, 9.2, 9.0, 8.8]
  const upgradeThresholds = [1000, 5000, 20000, 50000]

  return (
    <View className="min-h-screen bg-gray-50 pb-6">
      {/* 顶部用户信息区 */}
      <View className="bg-gradient-to-br from-red-500 to-red-600 px-4 pt-12 pb-8">
        <View className="flex items-center justify-between mb-6">
          <Text className="text-xl font-bold text-white">我的</Text>
          <View className="flex items-center gap-4">
            <View className="relative" onClick={goToNotifications}>
              <Bell size={22} color="#fff" />
              {unreadCount > 0 && (
                <View className="absolute -top-1 -right-1 bg-white rounded-full min-w-4 h-4 flex items-center justify-center">
                  <Text className="text-xs text-red-600">{unreadCount > 99 ? '99+' : unreadCount}</Text>
                </View>
              )}
            </View>
            <View onClick={goToSettings}>
              <Settings size={22} color="#fff" />
            </View>
          </View>
        </View>

        {/* 用户信息卡片 */}
        <View className="flex items-center gap-4 bg-white bg-opacity-20 rounded-2xl p-4">
          <View className="relative">
            {userInfo.avatar ? (
              <Image
                src={userInfo.avatar}
                className="w-16 h-16 rounded-full border-2 border-white"
                mode="aspectFill"
              />
            ) : (
              <View className="w-16 h-16 rounded-full bg-white bg-opacity-30 flex items-center justify-center border-2 border-white">
                <User size={32} color="#fff" />
              </View>
            )}
            {isLoggedIn && (
              <View className="absolute -bottom-1 -right-1 bg-green-500 rounded-full p-1 border-2 border-white">
                <View className="w-2 h-2 rounded-full bg-white" />
              </View>
            )}
          </View>
          <View className="flex-1">
            <Text className="text-lg font-bold text-white">{userInfo.nickname}</Text>
            <Text className="text-sm text-white text-opacity-80 mt-1">
              {isLoggedIn ? '会员用户' : '点击登录领取更多福利'}
            </Text>
          </View>
          {!isLoggedIn ? (
            <Button size="sm" className="bg-white text-red-600" onClick={goToLogin}>
              <Text className="text-sm font-medium">登录</Text>
            </Button>
          ) : (
            <View onClick={handleLogout}>
              <LogOut size={20} color="#fff" />
            </View>
          )}
        </View>
      </View>

      {/* 资产卡片 */}
      <Card className="mx-4 -mt-6 relative z-10 shadow-lg">
        <CardContent className="p-4">
          <View className="flex justify-around">
            <View className="flex flex-col items-center" onClick={goToRecharge}>
              <Text className="text-2xl font-bold text-gray-900">¥{balance?.balance || '0.00'}</Text>
              <Text className="text-xs text-gray-500 mt-1">余额</Text>
            </View>
            
            <View className="w-px bg-gray-200" />
            
            <View className="flex flex-col items-center" onClick={goToPoints}>
              <View className="flex items-center gap-1">
                <Text className="text-2xl font-bold text-amber-500">{pointsData?.points || 0}</Text>
                <Star size={16} color="#f59e0b" filled />
              </View>
              <Text className="text-xs text-gray-500 mt-1">积分</Text>
            </View>
            
            <View className="w-px bg-gray-200" />
            
            <View className="flex flex-col items-center" onClick={goToCoupons}>
              <View className="relative">
                <Text className="text-2xl font-bold text-red-600">{couponCount}</Text>
                {couponCount > 0 && (
                  <View className="absolute -top-1 -right-3 bg-red-600 rounded-full min-w-4 h-4 flex items-center justify-center px-1">
                    <Text className="text-xs text-white">{couponCount > 99 ? '99+' : couponCount}</Text>
                  </View>
                )}
              </View>
              <Text className="text-xs text-gray-500 mt-1">优惠券</Text>
            </View>
          </View>
          
          {/* 签到入口 */}
          {isLoggedIn && (
            <View className="mt-4 pt-3 border-t border-gray-100">
              <View className="flex items-center justify-between">
                <View className="flex items-center gap-2">
                  <Calendar size={16} color="#22c55e" />
                  <Text className="text-sm text-gray-600">每日签到</Text>
                  {pointsData?.consecutive_days && pointsData.consecutive_days > 0 && (
                    <Badge variant="outline" className="text-xs bg-green-50 text-green-600 border-green-200">
                      连续{pointsData.consecutive_days}天
                    </Badge>
                  )}
                </View>
                <View className="flex items-center gap-2">
                  {pointsData?.signed_today ? (
                    <View className="px-3 py-1 bg-gray-100 rounded-full">
                      <Text className="text-xs text-gray-500">已签到</Text>
                    </View>
                  ) : (
                    <Button size="sm" className="bg-green-500" onClick={handleSignIn}>
                      <Text className="text-xs text-white">签到+1积分</Text>
                    </Button>
                  )}
                </View>
              </View>
            </View>
          )}
        </CardContent>
      </Card>

      {/* 会员等级卡片 */}
      {isLoggedIn && pointsData && (
        <Card className="mx-4 mt-3 bg-gradient-to-r from-amber-500 to-orange-500 shadow-md">
          <CardContent className="p-4">
            <View className="flex items-center justify-between">
              <View className="flex items-center gap-3">
                <View className="w-12 h-12 rounded-full bg-white bg-opacity-20 flex items-center justify-center">
                  <Crown size={24} color="#fff" />
                </View>
                <View>
                  <View className="flex items-center gap-2">
                    <Text className="text-lg font-bold text-white">
                      {memberLevels[pointsData.member_level]}
                    </Text>
                    <Badge className="bg-white bg-opacity-20 text-white border-0">
                      {memberDiscounts[pointsData.member_level]}折
                    </Badge>
                  </View>
                  <Text className="text-sm text-white text-opacity-80">
                    累计 {pointsData.total_points} 积分
                  </Text>
                </View>
              </View>
              <View className="flex flex-col items-end">
                {pointsData.member_level < 4 && (
                  <>
                    <Text className="text-xs text-white text-opacity-80">
                      升级还需 {upgradeThresholds[pointsData.member_level] - pointsData.total_points}
                    </Text>
                    <View className="w-24 h-2 bg-white bg-opacity-20 rounded-full mt-1 overflow-hidden">
                      <View 
                        className="h-full bg-white rounded-full" 
                        style={{ 
                          width: `${Math.min(100, (pointsData.total_points / upgradeThresholds[pointsData.member_level]) * 100)}%` 
                        }}
                      />
                    </View>
                  </>
                )}
              </View>
            </View>
          </CardContent>
        </Card>
      )}

      {/* 订单统计 */}
      <Card className="mx-4 mt-3">
        <CardContent className="p-4">
          <View className="flex items-center justify-between mb-4">
            <Text className="font-semibold">我的订单</Text>
            <View className="flex items-center" onClick={() => goToOrders()}>
              <Text className="text-sm text-gray-500">全部订单</Text>
              <ChevronRight size={16} color="#9ca3af" />
            </View>
          </View>
          
          <View className="flex justify-around py-2">
            {[
              { key: 'pending', label: '待支付', color: 'from-orange-400 to-orange-500', icon: '💰' },
              { key: 'paid', label: '待发货', color: 'from-blue-400 to-blue-500', icon: '📦' },
              { key: 'shipped', label: '已发货', color: 'from-purple-400 to-purple-500', icon: '🚚' },
              { key: 'completed', label: '已完成', color: 'from-green-400 to-green-500', icon: '✅' },
            ].map((item) => (
              <View 
                key={item.key}
                className="flex flex-col items-center"
                onClick={() => goToOrders(item.key)}
              >
                <View className="relative">
                  <View className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center shadow-sm`}>
                    <Text className="text-xl">{item.icon}</Text>
                  </View>
                  {orderStats[item.key as keyof OrderStats] > 0 && (
                    <View className="absolute -top-1 -right-1 bg-red-600 rounded-full w-5 h-5 flex items-center justify-center shadow">
                      <Text className="text-xs text-white">{orderStats[item.key as keyof OrderStats] > 99 ? '99+' : orderStats[item.key as keyof OrderStats]}</Text>
                    </View>
                  )}
                </View>
                <Text className="text-xs text-gray-600 mt-2">{item.label}</Text>
              </View>
            ))}
          </View>
        </CardContent>
      </Card>

      {/* 特色服务 */}
      <Card className="mx-4 mt-3">
        <CardContent className="p-4">
          <View className="flex items-center gap-2 mb-3">
            <Gift size={16} color="#dc2626" />
            <Text className="font-semibold">特色服务</Text>
          </View>
          <View className="grid grid-cols-4 gap-3">
            <View className="flex flex-col items-center" onClick={goToFavorites}>
              <View className="w-12 h-12 rounded-2xl bg-red-50 flex items-center justify-center mb-1">
                <Heart size={22} color="#dc2626" />
              </View>
              <Text className="text-xs text-gray-600">我的收藏</Text>
            </View>
            <View className="flex flex-col items-center" onClick={goToAddress}>
              <View className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center mb-1">
                <MapPin size={22} color="#3b82f6" />
              </View>
              <Text className="text-xs text-gray-600">收货地址</Text>
            </View>
            <View className="flex flex-col items-center" onClick={goToPoints}>
              <View className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center mb-1">
                <Star size={22} color="#f59e0b" />
              </View>
              <Text className="text-xs text-gray-600">积分中心</Text>
            </View>
            <View className="flex flex-col items-center" onClick={goToCoupons}>
              <View className="w-12 h-12 rounded-2xl bg-orange-50 flex items-center justify-center mb-1">
                <Ticket size={22} color="#f97316" />
              </View>
              <Text className="text-xs text-gray-600">优惠券</Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 其他功能 */}
      <Card className="mx-4 mt-3">
        <CardContent className="p-0">
          {[
            { icon: '🎧', label: '客服中心', color: 'bg-purple-50 text-purple-500', path: '/pages/customer-service/customer-service' },
            { icon: '💬', label: '意见栏', color: 'bg-orange-50 text-orange-500', path: '/pages/suggestions/suggestions' },
            { icon: '📝', label: '投诉建议', color: 'bg-red-50 text-red-500', path: '/pages/complaint/index' },
            { icon: '⚙️', label: '设置', color: 'bg-gray-50 text-gray-500', path: '/pages/settings/settings' },
          ].map((item, index) => (
            <View
              key={item.label}
              className={`flex items-center justify-between p-4 ${index < 3 ? 'border-b border-gray-100' : ''}`}
              onClick={() => Taro.navigateTo({ url: item.path })}
            >
              <View className="flex items-center gap-3">
                <View className={`w-8 h-8 rounded-lg ${item.color} flex items-center justify-center`}>
                  <Text className="text-base">{item.icon}</Text>
                </View>
                <Text>{item.label}</Text>
              </View>
              <ChevronRight size={18} color="#9ca3af" />
            </View>
          ))}
        </CardContent>
      </Card>

      {/* 登录提示 */}
      {!isLoggedIn && (
        <Card className="mx-4 mt-3 mb-4 border-2 border-red-200 bg-red-50">
          <CardContent className="p-4">
            <View className="flex items-center justify-between">
              <View className="flex-1" style={{ marginRight: '8px' }}>
                <View className="flex items-center gap-2">
                  <Gift size={18} color="#dc2626" />
                  <Text className="font-semibold text-red-600">新用户福利</Text>
                </View>
                <Text className="text-sm text-gray-600 mt-1">登录即送3元无门槛优惠券</Text>
              </View>
              <Button size="sm" className="bg-gradient-to-r from-red-500 to-red-600" onClick={goToLogin}>
                <Text className="text-white text-sm font-medium">立即登录</Text>
              </Button>
            </View>
          </CardContent>
        </Card>
      )}
    </View>
  )
}
