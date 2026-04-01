import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Calendar, Gift, Star } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogFooter } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Network } from '@/network'

const LEVEL_CONFIG = [
  { level: 1, name: '普通会员', minPoints: 0, discount: 1.0, color: '#9ca3af' },
  { level: 2, name: '铜牌会员', minPoints: 100, discount: 0.98, color: '#cd7f32' },
  { level: 3, name: '银牌会员', minPoints: 500, discount: 0.95, color: '#c0c0c0' },
  { level: 4, name: '金牌会员', minPoints: 2000, discount: 0.92, color: '#ffd700' },
  { level: 5, name: '钻石会员', minPoints: 5000, discount: 0.88, color: '#b9f2ff' },
]

export default function Points() {
  const [pointsInfo, setPointsInfo] = useState<any>(null)
  const [records, setRecords] = useState<any[]>([])
  const [checkingIn, setCheckingIn] = useState(false)
  const [showExchangeDialog, setShowExchangeDialog] = useState(false)
  const [exchangePoints, setExchangePoints] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) {
      Taro.showToast({ title: '请先登录', icon: 'none' })
      return
    }

    try {
      const [pointsRes, recordsRes] = await Promise.all([
        Network.request({ url: '/api/points', data: { user_id: userId } }),
        Network.request({ url: '/api/points/records', data: { user_id: userId } })
      ])

      if (pointsRes.data?.data) {
        setPointsInfo(pointsRes.data.data)
      }
      if (recordsRes.data?.data) {
        setRecords(recordsRes.data.data)
      }
    } catch (error) {
      console.error('加载数据失败:', error)
    }
  }

  const handleCheckIn = async () => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) {
      Taro.showToast({ title: '请先登录', icon: 'none' })
      return
    }

    try {
      setCheckingIn(true)
      const res = await Network.request({
        url: '/api/points/check-in',
        method: 'POST',
        data: { user_id: userId }
      })

      if (res.data?.success) {
        Taro.showToast({ title: `签到成功 +${res.data.points}积分`, icon: 'success' })
        loadData()
      } else {
        Taro.showToast({ title: res.data?.message || '签到失败', icon: 'none' })
      }
    } catch (error) {
      console.error('签到失败:', error)
      Taro.showToast({ title: '签到失败', icon: 'none' })
    } finally {
      setCheckingIn(false)
    }
  }

  const handleExchange = () => {
    setShowExchangeDialog(true)
    setExchangePoints('')
  }

  const confirmExchange = async () => {
    const points = parseInt(exchangePoints)
    if (Number.isNaN(points) || points < 1) {
      Taro.showToast({ title: '请输入有效积分数量', icon: 'none' })
      return
    }

    if (points > (pointsInfo?.points || 0)) {
      Taro.showToast({ title: '积分不足', icon: 'none' })
      return
    }

    try {
      const userId = Taro.getStorageSync('userId')
      const result = await Network.request({
        url: '/api/points/exchange',
        method: 'POST',
        data: { user_id: userId, points }
      })

      if (result.data?.success) {
        Taro.showToast({ title: result.data.message, icon: 'success' })
        setShowExchangeDialog(false)
        loadData()
      } else {
        Taro.showToast({ title: result.data?.msg || '兑换失败', icon: 'none' })
      }
    } catch (error) {
      Taro.showToast({ title: '兑换失败', icon: 'none' })
    }
  }

  const getNextLevel = () => {
    if (!pointsInfo?.total_points) return LEVEL_CONFIG[1]
    for (const level of LEVEL_CONFIG) {
      if (pointsInfo.total_points < level.minPoints) {
        return level
      }
    }
    return null
  }

  const nextLevel = getNextLevel()
  const currentLevel = pointsInfo?.levelInfo || LEVEL_CONFIG[0]

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 积分卡片 */}
      <Card className="m-4 bg-gradient-to-r from-red-500 to-red-600">
        <CardContent className="p-6">
          <View className="flex items-center justify-between mb-4">
            <View>
              <Text className="text-white text-opacity-80 text-sm">我的积分</Text>
              <Text className="text-white text-4xl font-bold">{pointsInfo?.points || 0}</Text>
            </View>
            <View className="text-right">
              <View className="px-3 py-1 bg-white bg-opacity-20 rounded-full">
                <Text className="text-white text-sm">{currentLevel.name}</Text>
              </View>
              <Text className="text-white text-opacity-80 text-xs mt-1">
                享受{((1 - currentLevel.discount) * 10).toFixed(0)}折优惠
              </Text>
            </View>
          </View>

          {/* 等级进度条 */}
          {nextLevel && (
            <View className="mt-4">
              <View className="flex justify-between text-xs text-white text-opacity-80 mb-1">
                <Text>{currentLevel.name}</Text>
                <Text>距离{nextLevel.name}还需{nextLevel.minPoints - (pointsInfo?.total_points || 0)}积分</Text>
              </View>
              <View className="h-2 bg-white bg-opacity-20 rounded-full overflow-hidden">
                <View
                  className="h-full bg-white rounded-full"
                  style={{ width: `${Math.min(100, ((pointsInfo?.total_points || 0) / nextLevel.minPoints) * 100)}%` }}
                />
              </View>
            </View>
          )}

          <View className="flex gap-3 mt-4">
            <Button className="flex-1 bg-white text-red-600" onClick={handleCheckIn} disabled={checkingIn}>
              <Calendar size={16} color="#dc2626" className="mr-1" />
              <Text className="text-red-600">{checkingIn ? '签到中...' : '每日签到'}</Text>
            </Button>
            <Button variant="outline" className="flex-1 border-white text-white" onClick={handleExchange}>
              <Gift size={16} color="#fff" className="mr-1" />
              <Text className="text-white">积分兑换</Text>
            </Button>
          </View>
        </CardContent>
      </Card>

      {/* 积分规则说明 */}
      <Card className="mx-4 mb-4">
        <CardContent className="p-4">
          <Text className="font-semibold mb-3">积分规则</Text>
          <View className="space-y-2 text-sm text-gray-600">
            <Text>• 实付满100元得1积分</Text>
            <Text>• 1积分可抵扣1元</Text>
            <Text>• 每日签到获得5积分</Text>
            <Text>• 连续签到每天额外+1积分（最高+10）</Text>
            <Text>• 连续签到7天额外奖励20积分</Text>
            <Text>• 评价商品获得5积分</Text>
          </View>
        </CardContent>
      </Card>

      {/* 会员等级说明 */}
      <Card className="mx-4 mb-4">
        <CardContent className="p-4">
          <Text className="font-semibold mb-3">会员等级</Text>
          <View className="space-y-3">
            {LEVEL_CONFIG.map((level) => (
              <View key={level.level} className="flex items-center justify-between">
                <View className="flex items-center gap-2">
                  <View
                    className="w-6 h-6 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: level.color }}
                  >
                    <Star size={14} color="#fff" />
                  </View>
                  <Text className="text-sm">{level.name}</Text>
                </View>
                <View className="flex items-center gap-2">
                  <Text className="text-xs text-gray-500">累计{level.minPoints}积分</Text>
                  <Text className="text-xs text-red-500">{(level.discount * 10).toFixed(1)}折</Text>
                </View>
              </View>
            ))}
          </View>
        </CardContent>
      </Card>

      {/* 积分记录 */}
      <Card className="mx-4 mb-4">
        <CardContent className="p-4">
          <Text className="font-semibold mb-3">积分记录</Text>
          {records.length === 0 ? (
            <Text className="text-sm text-gray-400 text-center py-4">暂无记录</Text>
          ) : (
            <View className="space-y-3">
              {records.map((record) => (
                <View key={record.id} className="flex items-center justify-between py-2 border-b border-gray-100">
                  <View>
                    <Text className="text-sm">{record.description}</Text>
                    <Text className="text-xs text-gray-400">
                      {new Date(record.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  <Text className={`font-semibold ${record.points > 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {record.points > 0 ? '+' : ''}{record.points}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </CardContent>
      </Card>

      {/* 积分兑换弹窗 */}
      <Dialog open={showExchangeDialog} onOpenChange={setShowExchangeDialog}>
        <DialogContent>
          <DialogHeader>
            <Text className="text-lg font-bold">积分兑换</Text>
          </DialogHeader>
          <View className="py-4">
            <Text className="text-sm text-gray-500 mb-2">输入要兑换的积分（1积分=1元）</Text>
            <View className="bg-gray-50 rounded-lg px-4 py-3">
              <Input
                className="bg-transparent w-full"
                type="number"
                placeholder="输入积分数量"
                value={exchangePoints}
                onInput={(e) => setExchangePoints(e.detail.value)}
              />
            </View>
            <Text className="text-xs text-gray-400 mt-2">
              当前积分: {pointsInfo?.points || 0}，可兑换 ¥{pointsInfo?.points || 0}
            </Text>
          </View>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowExchangeDialog(false)}>
              取消
            </Button>
            <Button onClick={confirmExchange}>
              确认兑换
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </View>
  )
}
