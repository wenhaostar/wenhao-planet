import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Ticket, Clock, RefreshCw, Gift, Sparkles, ChevronRight } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Network } from '@/network'

interface Coupon {
  id: string
  amount: string
  type: string
  min_amount: string
  status: string
  source: string
  expired_at: string
  used_at: string
  created_at: string
}

const sourceMap: Record<string, string> = {
  new_user: '新用户福利',
  recharge: '充值赠送',
  manual: '系统发放',
  order: '订单奖励',
  points: '积分兑换'
}

const statusTabs = [
  { value: 'all', label: '全部' },
  { value: 'available', label: '可用' },
  { value: 'used', label: '已使用' },
  { value: 'expired', label: '已过期' }
]

export default function Coupons() {
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [currentTab, setCurrentTab] = useState('all')
  const [stats, setStats] = useState({
    total: 0,
    available: 0,
    used: 0,
    expired: 0
  })

  useEffect(() => {
    loadCoupons()
  }, [])

  const loadCoupons = async () => {
    try {
      setLoading(true)
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      
      const res = await Network.request({
        url: '/api/coupons',
        method: 'GET',
        data: { user_id: userId }
      })
      
      console.log('优惠券响应:', res.data)
      if (res.data?.data) {
        const data = res.data.data
        setCoupons(data)
        setStats({
          total: data.length,
          available: data.filter((c: Coupon) => c.status === 'available').length,
          used: data.filter((c: Coupon) => c.status === 'used').length,
          expired: data.filter((c: Coupon) => c.status === 'expired').length
        })
      }
    } catch (error) {
      console.error('加载优惠券失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const onRefresh = async () => {
    setRefreshing(true)
    await loadCoupons()
    Taro.showToast({ title: '刷新成功', icon: 'success' })
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
  }

  const getDaysLeft = (expiredAt: string) => {
    if (!expiredAt) return null
    const now = new Date()
    const expired = new Date(expiredAt)
    const diff = Math.ceil((expired.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    if (diff < 0) return '已过期'
    if (diff === 0) return '今日到期'
    if (diff <= 3) return `仅剩${diff}天`
    return `${diff}天后到期`
  }

  const getFilteredCoupons = () => {
    if (currentTab === 'all') return coupons
    return coupons.filter(c => c.status === currentTab)
  }

  const getCouponStyle = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-gradient-to-r from-red-600 to-red-500'
      case 'used':
        return 'bg-gray-400'
      case 'expired':
        return 'bg-gray-300'
      default:
        return 'bg-gray-400'
    }
  }

  const getCouponStatusStyle = (status: string) => {
    switch (status) {
      case 'available':
        return 'text-red-600 bg-red-50'
      case 'used':
        return 'text-gray-500 bg-gray-100'
      case 'expired':
        return 'text-gray-400 bg-gray-50'
      default:
        return 'text-gray-500 bg-gray-100'
    }
  }

  const renderSkeleton = () => (
    <View className="min-h-screen bg-gray-50">
      <View className="bg-white px-4 py-3">
        <Skeleton className="h-10 w-full" />
      </View>
      <View className="p-4 space-y-3">
        {[1, 2, 3].map(i => (
          <Card key={i}>
            <CardContent className="p-0">
              <View className="flex">
                <Skeleton className="w-24 h-24" />
                <View className="flex-1 p-4">
                  <Skeleton className="h-4 w-32 mb-2" />
                  <Skeleton className="h-3 w-full mb-2" />
                  <Skeleton className="h-3 w-24" />
                </View>
              </View>
            </CardContent>
          </Card>
        ))}
      </View>
    </View>
  )

  return (
    <View className="min-h-screen bg-gray-50 pb-4">
      {/* 顶部标题栏 */}
      <View className="bg-gradient-to-r from-red-600 to-red-500 px-4 py-4 sticky top-0 z-10">
        <View className="flex items-center justify-between">
          <Text className="text-lg font-bold text-white">我的优惠券</Text>
          <View onClick={onRefresh}>
            <RefreshCw size={20} color="#fff" className={refreshing ? 'animate-spin' : ''} />
          </View>
        </View>
      </View>

      {/* 统计卡片 */}
      <View className="bg-white px-4 py-4 border-b border-gray-100">
        <View className="flex items-center justify-between text-center">
          <View 
            className="flex-1 p-3 bg-red-50 rounded-xl"
            onClick={() => setCurrentTab('available')}
          >
            <Text className="text-2xl font-bold text-red-600">{stats.available}</Text>
            <Text className="text-xs text-red-600 mt-1">可用优惠券</Text>
          </View>
          <View className="w-2" />
          <View className="flex-1 p-3 bg-gray-50 rounded-xl">
            <Text className="text-2xl font-bold text-gray-600">{stats.used}</Text>
            <Text className="text-xs text-gray-500 mt-1">已使用</Text>
          </View>
          <View className="w-2" />
          <View className="flex-1 p-3 bg-gray-50 rounded-xl">
            <Text className="text-2xl font-bold text-gray-400">{stats.expired}</Text>
            <Text className="text-xs text-gray-400 mt-1">已过期</Text>
          </View>
        </View>
      </View>

      {/* 筛选标签 */}
      <View className="bg-white px-4 py-2 border-b border-gray-100">
        <View className="flex items-center gap-3">
          {statusTabs.map((tab) => (
            <View
              key={tab.value}
              className={`pb-2 border-b-2 transition-all ${
                currentTab === tab.value ? 'border-red-600' : 'border-transparent'
              }`}
              onClick={() => setCurrentTab(tab.value)}
            >
              <Text className={`text-sm font-medium ${
                currentTab === tab.value ? 'text-red-600' : 'text-gray-600'
              }`}
              >
                {tab.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* 刷新提示 */}
      {refreshing && (
        <View className="flex items-center justify-center py-2 bg-gray-50">
          <RefreshCw size={16} color="#dc2626" className="animate-spin mr-2" />
          <Text className="text-sm text-gray-500">刷新中...</Text>
        </View>
      )}

      {loading && !refreshing ? renderSkeleton() : (
        <>
          {/* 可用优惠券提示 */}
          {currentTab === 'available' && stats.available > 0 && (
            <View className="mx-4 mt-3 p-3 bg-gradient-to-r from-red-50 to-orange-50 rounded-xl flex items-center gap-3">
              <View className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                <Gift size={20} color="#dc2626" />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-medium text-red-700">您有 {stats.available} 张可用优惠券</Text>
                <Text className="text-xs text-red-600 mt-1">下单时可抵扣现金</Text>
              </View>
              <ChevronRight size={16} color="#dc2626" />
            </View>
          )}

          {/* 优惠券列表 */}
          {getFilteredCoupons().length === 0 ? (
            <View className="flex flex-col items-center justify-center py-20">
              <Ticket size={64} color="#d1d5db" />
              <Text className="block text-gray-500 mt-4">
                {currentTab === 'all' ? '暂无优惠券' : 
                 currentTab === 'available' ? '暂无可用优惠券' : 
                 currentTab === 'used' ? '暂无已使用优惠券' : '暂无已过期优惠券'}
              </Text>
              {currentTab !== 'all' && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => setCurrentTab('all')}
                >
                  查看全部
                </Button>
              )}
            </View>
          ) : (
            <View className="p-4 space-y-3">
              {getFilteredCoupons().map((coupon) => (
                <Card key={coupon.id} className="overflow-hidden">
                  <CardContent className="p-0">
                    <View className="flex">
                      {/* 左侧金额 */}
                      <View className={`w-28 ${getCouponStyle(coupon.status)} flex flex-col items-center justify-center py-4 relative`}>
                        <Text className="text-white text-sm">
                          {coupon.type === 'percent' ? '折扣' : '¥'}
                        </Text>
                        <Text className="text-white text-3xl font-bold">
                          {coupon.type === 'percent' ? coupon.amount : coupon.amount}
                        </Text>
                        {coupon.type === 'percent' ? (
                          <Text className="text-white text-xs mt-1">折扣券</Text>
                        ) : parseFloat(coupon.min_amount) > 0 ? (
                          <Text className="text-white text-xs mt-1">满{coupon.min_amount}可用</Text>
                        ) : (
                          <Text className="text-white text-xs mt-1">无门槛</Text>
                        )}
                        {/* 虚线分割 */}
                        <View className="absolute right-0 top-0 bottom-0 w-1">
                          <View className="absolute -left-2 w-2 h-4 bg-gray-50 rounded-b-full" />
                          <View className="absolute -left-2 w-2 h-4 top-8 bg-gray-50 rounded-b-full" />
                          <View className="absolute -left-2 w-2 h-4 top-16 bg-gray-50 rounded-b-full" />
                          <View className="absolute -left-2 w-2 h-4 top-24 bg-gray-50 rounded-b-full" />
                        </View>
                      </View>

                      {/* 右侧信息 */}
                      <View className="flex-1 p-3">
                        <View className="flex items-center justify-between mb-2">
                          <View className="flex items-center gap-2">
                            <Sparkles size={14} color="#f97316" />
                            <Text className="font-semibold text-gray-800">
                              {sourceMap[coupon.source] || coupon.source || '优惠券'}
                            </Text>
                          </View>
                          <View className={`px-2 py-1 rounded-full text-xs ${getCouponStatusStyle(coupon.status)}`}>
                            {coupon.status === 'available' && '可使用'}
                            {coupon.status === 'used' && '已使用'}
                            {coupon.status === 'expired' && '已过期'}
                          </View>
                        </View>

                        {coupon.min_amount && parseFloat(coupon.min_amount) > 0 && (
                          <View className="flex items-center gap-1 mb-2">
                            <Text className="text-xs text-gray-500">订单满</Text>
                            <Text className="text-xs text-red-600 font-medium">¥{coupon.min_amount}</Text>
                            <Text className="text-xs text-gray-500">可用</Text>
                          </View>
                        )}

                        <View className="flex items-center justify-between mt-2">
                          <View className="flex items-center gap-1">
                            <Clock size={12} color="#9ca3af" />
                            <Text className={`text-xs ${coupon.status === 'available' && getDaysLeft(coupon.expired_at)?.includes('天') ? 'text-red-500' : 'text-gray-400'}`}>
                              {coupon.status === 'used' && coupon.used_at
                                ? `使用于 ${formatDate(coupon.used_at)}`
                                : coupon.expired_at
                                ? `${formatDate(coupon.created_at)} - ${formatDate(coupon.expired_at)}`
                                : '永久有效'}
                            </Text>
                          </View>
                          {coupon.status === 'available' && coupon.expired_at && (
                            <Text className="text-xs text-red-500 font-medium">
                              {getDaysLeft(coupon.expired_at)}
                            </Text>
                          )}
                        </View>

                        {/* 使用按钮 */}
                        {coupon.status === 'available' && (
                          <View className="mt-3 flex justify-end">
                            <Button
                              size="sm"
                              className="bg-red-600 hover:bg-red-700"
                              onClick={() => Taro.switchTab({ url: '/pages/index/index' })}
                            >
                              去使用
                            </Button>
                          </View>
                        )}
                      </View>
                    </View>
                  </CardContent>
                </Card>
              ))}
            </View>
          )}
        </>
      )}
    </View>
  )
}
