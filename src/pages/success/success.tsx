import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Check, Calendar } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Network } from '@/network'

interface Order {
  id: string
  order_no: string
  total_amount: string
}

interface PointsInfo {
  points: number
  check_in_days: number
  last_check_in: string
}

export default function Success() {
  const [order, setOrder] = useState<Order | null>(null)
  const [showSignInPopup, setShowSignInPopup] = useState(false)
  const [pointsInfo, setPointsInfo] = useState<PointsInfo | null>(null)
  const [signInResult, setSignInResult] = useState<{ success: boolean; points?: number; message?: string } | null>(null)
  const [signingIn, setSigningIn] = useState(false)

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params
    if (params?.id) {
      loadOrder(params.id)
    }
    // 显示签到弹窗
    checkAndShowSignIn()
  }, [])

  const loadOrder = async (orderId: string) => {
    try {
      const res = await Network.request({
        url: `/api/orders/${orderId}`,
        method: 'GET'
      })
      console.log('订单详情响应:', res.data)
      if (res.data?.data) {
        setOrder(res.data.data)
      }
    } catch (error) {
      console.error('加载订单失败:', error)
    }
  }

  const checkAndShowSignIn = async () => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) return

    try {
      const res = await Network.request({
        url: '/api/points',
        method: 'GET',
        data: { user_id: userId }
      })
      
      if (res.data?.data) {
        setPointsInfo(res.data.data)
        
        // 检查今天是否已签到
        const lastCheckIn = res.data.data.last_check_in
        if (lastCheckIn) {
          const lastDate = new Date(lastCheckIn).toDateString()
          const today = new Date().toDateString()
          if (lastDate !== today) {
            // 今天未签到，显示弹窗
            setTimeout(() => setShowSignInPopup(true), 500)
          }
        } else {
          // 从未签到过，显示弹窗
          setTimeout(() => setShowSignInPopup(true), 500)
        }
      }
    } catch (error) {
      console.error('检查签到状态失败:', error)
    }
  }

  const handleSignIn = async () => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) return

    try {
      setSigningIn(true)
      const res = await Network.request({
        url: '/api/points/check-in',
        method: 'POST',
        data: { user_id: userId }
      })

      if (res.data?.success) {
        setSignInResult({
          success: true,
          points: res.data.points,
          message: res.data.is_seventh_day ? '连续7天签到，额外奖励5积分！' : '签到成功'
        })
        // 更新积分信息
        setPointsInfo((prev: any) => ({
          ...prev,
          points: (prev?.points || 0) + res.data.points,
          check_in_days: res.data.check_in_days
        }))
      } else if (res.data?.already_checked_in) {
        setSignInResult({
          success: false,
          message: '今日已签到'
        })
      } else {
        setSignInResult({
          success: false,
          message: res.data?.message || '签到失败'
        })
      }
    } catch (error) {
      console.error('签到失败:', error)
      setSignInResult({
        success: false,
        message: '签到失败'
      })
    } finally {
      setSigningIn(false)
    }
  }

  const closeSignInPopup = () => {
    setShowSignInPopup(false)
    setSignInResult(null)
  }

  const goToOrders = () => {
    Taro.switchTab({ url: '/pages/orders/orders' })
  }

  const goToHome = () => {
    Taro.switchTab({ url: '/pages/index/index' })
  }

  return (
    <View className="min-h-screen bg-gray-50">
      <Card>
        <CardContent className="p-8">
          <View className="flex flex-col items-center">
            <View className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mb-4">
              <Check size={48} color="#16a34a" />
            </View>

            <Text className="block text-xl font-bold text-gray-900 mb-2">
              支付成功
            </Text>

            <Text className="block text-sm text-gray-500 mb-6">
              订单已创建，请等待商家发货
            </Text>

            {order && (
              <View className="w-full bg-gray-50 rounded-lg p-4 mb-6">
                <View className="flex justify-between mb-2">
                  <Text className="text-sm text-gray-600">订单编号</Text>
                  <Text className="text-sm font-semibold">{order.order_no}</Text>
                </View>
                <View className="flex justify-between">
                  <Text className="text-sm text-gray-600">订单金额</Text>
                  <Text className="text-sm font-bold text-red-600">¥{order.total_amount}</Text>
                </View>
              </View>
            )}

            <View className="flex gap-3 w-full">
              <Button variant="outline" className="flex-1" onClick={goToHome}>
                继续购物
              </Button>
              <Button className="flex-1" onClick={goToOrders}>
                查看订单
              </Button>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 签到弹窗 */}
      {showSignInPopup && (
        <View 
          className="fixed inset-0 flex items-center justify-center z-50"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
        >
          <View 
            className="bg-white rounded-2xl p-6 mx-8 max-w-sm relative"
            style={{ width: '300px' }}
          >
            {/* 关闭按钮 */}
            <View 
              className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center"
              onClick={closeSignInPopup}
            >
              <Text className="text-gray-400 text-xl">×</Text>
            </View>
            
            {signInResult ? (
              // 签到结果
              <View className="flex flex-col items-center">
                <View className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
                  <Check size={32} color="#16a34a" />
                </View>
                <Text className="text-lg font-semibold text-center mb-2">
                  {signInResult.message}
                </Text>
                {signInResult.success && signInResult.points && (
                  <Text className="text-2xl font-bold text-red-600 mb-2">
                    +{signInResult.points}积分
                  </Text>
                )}
                {signInResult.success && pointsInfo && (
                  <Text className="text-sm text-gray-500">
                    连续签到 {pointsInfo.check_in_days} 天
                  </Text>
                )}
                <Button 
                  className="w-full mt-6"
                  onClick={closeSignInPopup}
                >
                  确定
                </Button>
              </View>
            ) : (
              // 签到提示
              <View className="flex flex-col items-center">
                <View className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-4">
                  <Calendar size={32} color="#dc2626" />
                </View>
                <Text className="text-lg font-semibold text-center mb-2">
                  每日签到
                </Text>
                <Text className="text-sm text-gray-500 text-center mb-1">
                  每日签到获得1积分
                </Text>
                <Text className="text-sm text-gray-500 text-center mb-4">
                  连续签到7天额外奖励5积分
                </Text>
                <View className="flex gap-3 w-full">
                  <Button 
                    variant="outline" 
                    className="flex-1"
                    onClick={closeSignInPopup}
                  >
                    稍后
                  </Button>
                  <Button 
                    className="flex-1"
                    onClick={handleSignIn}
                    disabled={signingIn}
                  >
                    {signingIn ? '签到中...' : '立即签到'}
                  </Button>
                </View>
              </View>
            )}
          </View>
        </View>
      )}
    </View>
  )
}
