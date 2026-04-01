import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Ticket, Clock } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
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
  manual: '系统发放'
}

export default function Coupons() {
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [loading, setLoading] = useState(true)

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
        setCoupons(res.data.data)
      }
    } catch (error) {
      console.error('加载优惠券失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateStr: string) => {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
  }

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      {loading ? (
        <View className="flex flex-col items-center justify-center py-20">
          <Text className="text-gray-500">加载中...</Text>
        </View>
      ) : coupons.length === 0 ? (
        <View className="flex flex-col items-center justify-center py-20">
          <Ticket size={64} color="#d1d5db" />
          <Text className="block text-gray-500 mt-4">暂无优惠券</Text>
        </View>
      ) : (
        <View className="space-y-3">
          {coupons.map((coupon) => (
            <Card key={coupon.id}>
              <CardContent className="p-0">
                <View className="flex">
                  {/* 左侧金额 */}
                  <View className="w-24 bg-red-600 flex flex-col items-center justify-center py-4">
                    <Text className="text-white text-sm">¥</Text>
                    <Text className="text-white text-3xl font-bold">{coupon.amount}</Text>
                    {coupon.type === 'no_threshold' && (
                      <Text className="text-white text-xs mt-1">无门槛</Text>
                    )}
                  </View>

                  {/* 右侧信息 */}
                  <View className="flex-1 p-4">
                    <View className="flex items-center justify-between mb-2">
                      <Text className="font-semibold">{sourceMap[coupon.source] || coupon.source}</Text>
                      {coupon.status === 'available' && (
                        <Badge>可用</Badge>
                      )}
                      {coupon.status === 'used' && (
                        <Badge variant="outline">已使用</Badge>
                      )}
                      {coupon.status === 'expired' && (
                        <Badge variant="destructive">已过期</Badge>
                      )}
                    </View>

                    {coupon.min_amount && parseFloat(coupon.min_amount) > 0 && (
                      <Text className="text-sm text-gray-500 mb-1">
                        满¥{coupon.min_amount}可用
                      </Text>
                    )}

                    <View className="flex items-center gap-1 text-xs text-gray-400 mt-2">
                      <Clock size={12} color="#9ca3af" />
                      <Text>
                        {coupon.status === 'used' && coupon.used_at
                          ? `使用于 ${formatDate(coupon.used_at)}`
                          : coupon.expired_at
                          ? `${formatDate(coupon.created_at)} - ${formatDate(coupon.expired_at)}`
                          : '永久有效'}
                      </Text>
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
