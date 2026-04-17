import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Wallet, Clock, RefreshCw, Gift, Crown, ChevronRight, Check, Sparkles } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Network } from '@/network'

interface Balance {
  balance: string
  total_recharged: string
  vip_level?: number
}

interface RechargeRecord {
  id: string
  amount: string
  status: string
  payment_screenshot: string
  created_at: string
}

const presetAmounts = [
  { amount: 10, bonus: 0, label: '¥10' },
  { amount: 20, bonus: 0, label: '¥20' },
  { amount: 50, bonus: 2, label: '¥50', highlight: true },
  { amount: 100, bonus: 5, label: '¥100', highlight: true },
  { amount: 200, bonus: 10, label: '¥200', highlight: true }
]

const vipBenefits = [
  { level: 1, name: '普通会员', discount: '无折扣', color: '#9ca3af' },
  { level: 2, name: '白银会员', discount: '9.8折', color: '#c0c0c0' },
  { level: 3, name: '黄金会员', discount: '9.5折', color: '#ffd700' },
  { level: 4, name: '铂金会员', discount: '9.2折', color: '#e5e4e2' },
  { level: 5, name: '钻石会员', discount: '8.8折', color: '#b9f2ff' }
]

export default function Recharge() {
  const [balance, setBalance] = useState<Balance | null>(null)
  const [records, setRecords] = useState<RechargeRecord[]>([])
  const [selectedAmount, setSelectedAmount] = useState<number>(100)
  const [customAmount, setCustomAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [pendingRecord, setPendingRecord] = useState<RechargeRecord | null>(null)
  const [showBenefit, setShowBenefit] = useState(false)

  useEffect(() => {
    loadBalance()
    loadRecords()
  }, [])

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

  const loadRecords = async () => {
    try {
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      const res = await Network.request({
        url: '/api/balance/recharge/records',
        method: 'GET',
        data: { user_id: userId }
      })
      console.log('充值记录响应:', res.data)
      if (res.data?.data) {
        setRecords(res.data.data)
        const pending = res.data.data.find((r: RechargeRecord) => r.status === 'pending')
        if (pending) {
          setPendingRecord(pending)
        }
      }
    } catch (error) {
      console.error('加载充值记录失败:', error)
    }
  }

  const onRefresh = async () => {
    setRefreshing(true)
    await Promise.all([loadBalance(), loadRecords()])
    Taro.showToast({ title: '刷新成功', icon: 'success' })
  }

  const getBonus = (amount: number) => {
    if (amount >= 200) return 10
    if (amount >= 100) return 5
    if (amount >= 50) return 2
    return 0
  }

  const getSelectedBonus = () => {
    const amount = customAmount ? parseInt(customAmount) : selectedAmount
    return getBonus(amount)
  }

  const createRecharge = async () => {
    const amount = customAmount ? parseInt(customAmount) : selectedAmount
    
    if (!amount || amount <= 0) {
      Taro.showToast({ title: '请选择或输入充值金额', icon: 'none' })
      return
    }

    try {
      setLoading(true)
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      
      const res = await Network.request({
        url: '/api/balance/recharge',
        method: 'POST',
        data: { user_id: userId, amount }
      })

      console.log('创建充值响应:', res.data)
      
      if (res.data?.code === 200) {
        setPendingRecord(res.data.data)
        loadRecords()
        Taro.showToast({ title: '请上传支付截图', icon: 'success' })
      } else if (res.data?.msg) {
        Taro.showToast({ title: res.data.msg, icon: 'none' })
      }
    } catch (error) {
      console.error('创建充值失败:', error)
      Taro.showToast({ title: '创建失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const chooseAndUploadScreenshot = async (recordId: string) => {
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
        await Network.request({
          url: `/api/balance/recharge/${recordId}/screenshot`,
          method: 'PUT',
          data: { screenshot_url: data.data.url }
        })

        Taro.showToast({ title: '上传成功，等待确认', icon: 'success' })
        loadRecords()
      }
    } catch (error) {
      console.error('上传支付截图失败:', error)
      Taro.showToast({ title: '上传失败', icon: 'none' })
    } finally {
      setUploading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const config: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' }> = {
      pending: { label: '待确认', variant: 'secondary' },
      paid: { label: '已完成', variant: 'default' },
      failed: { label: '失败', variant: 'destructive' }
    }
    const { label, variant } = config[status] || { label: status, variant: 'secondary' }
    return <Badge variant={variant}>{label}</Badge>
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('zh-CN')
  }

  const currentVip = vipBenefits.find(v => v.level === (balance?.vip_level || 1)) || vipBenefits[0]

  return (
    <View className="min-h-screen bg-gray-50 pb-4">
      {/* 顶部标题栏 */}
      <View className="bg-gradient-to-r from-red-600 to-red-500 px-4 py-4 sticky top-0 z-10">
        <View className="flex items-center justify-between">
          <Text className="text-lg font-bold text-white">充值中心</Text>
          <View onClick={onRefresh}>
            <RefreshCw size={20} color="#fff" className={refreshing ? 'animate-spin' : ''} />
          </View>
        </View>
      </View>

      {/* VIP会员卡片 */}
      <View className="mx-4 mt-4 p-4 bg-gradient-to-r from-amber-500 to-orange-500 rounded-2xl relative overflow-hidden">
        <View className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-8 -mt-8" />
        <View className="absolute bottom-0 left-0 w-24 h-24 bg-white opacity-10 rounded-full -ml-6 -mb-6" />
        <View className="flex items-center justify-between relative z-10">
          <View className="flex items-center gap-3">
            <View className="w-12 h-12 bg-white rounded-full flex items-center justify-center">
              <Crown size={24} color={currentVip.color} />
            </View>
            <View>
              <Text className="text-white font-semibold">{currentVip.name}</Text>
              <Text className="text-white text-opacity-80 text-xs mt-1">
                购物享 {currentVip.discount} 优惠
              </Text>
            </View>
          </View>
          <View 
            className="flex items-center gap-1 text-white text-xs"
            onClick={() => setShowBenefit(!showBenefit)}
          >
            <Text>会员权益</Text>
            <ChevronRight size={14} color="#fff" className={showBenefit ? 'rotate-90' : ''} />
          </View>
        </View>
        
        {/* 会员等级展开 */}
        {showBenefit && (
          <View className="mt-4 pt-4 border-t border-white border-opacity-20">
            <Text className="text-white text-xs mb-2">会员等级及权益</Text>
            <View className="flex flex-wrap gap-2">
              {vipBenefits.map((vip) => (
                <View 
                  key={vip.level}
                  className={`px-3 py-1 rounded-full text-xs ${
                    vip.level === currentVip.level 
                      ? 'bg-white text-orange-500' 
                      : 'bg-white bg-opacity-20 text-white'
                  }`}
                >
                  {vip.name} {vip.discount}
                </View>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* 余额卡片 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View className="flex items-center justify-between">
            <View className="flex items-center gap-3">
              <View className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center">
                <Wallet size={24} color="#dc2626" />
              </View>
              <View>
                <Text className="text-sm text-gray-500">账户余额</Text>
                <Text className="text-3xl font-bold text-red-600">
                  ¥{balance?.balance || '0.00'}
                </Text>
              </View>
            </View>
            <View className="text-right">
              <Text className="text-xs text-gray-500">累计充值</Text>
              <Text className="text-sm font-medium text-gray-700">
                ¥{balance?.total_recharged || '0.00'}
              </Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 待处理的充值 */}
      {pendingRecord && (
        <Card className="mx-4 mt-4 border-2 border-orange-300">
          <CardContent className="p-4">
            <View className="flex items-center justify-between mb-3">
              <View className="flex items-center gap-2">
                <Sparkles size={16} color="#f97316" />
                <Text className="font-semibold text-orange-600">待处理充值</Text>
              </View>
              {getStatusBadge(pendingRecord.status)}
            </View>
            <View className="flex items-center gap-3 mb-3">
              <Text className="text-3xl font-bold text-red-600">
                ¥{pendingRecord.amount}
              </Text>
              {getBonus(parseInt(pendingRecord.amount)) > 0 && (
                <View className="px-2 py-1 bg-orange-100 rounded-full">
                  <Text className="text-xs text-orange-600">
                    赠 ¥{getBonus(parseInt(pendingRecord.amount))}
                  </Text>
                </View>
              )}
            </View>
            <Button
              className="w-full bg-gradient-to-r from-orange-500 to-orange-600"
              onClick={() => chooseAndUploadScreenshot(pendingRecord.id)}
              disabled={uploading}
            >
              {uploading ? '上传中...' : '上传支付截图'}
            </Button>
            {pendingRecord.payment_screenshot && (
              <View className="mt-3 bg-gray-50 rounded-lg p-2">
                <Image
                  src={pendingRecord.payment_screenshot}
                  className="w-full h-40 rounded-lg"
                  mode="aspectFit"
                />
              </View>
            )}
          </CardContent>
        </Card>
      )}

      {/* 充值金额选择 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View className="flex items-center gap-2 mb-4">
            <Text className="font-semibold text-gray-800">选择充值金额</Text>
            <Text className="text-xs text-gray-500">（无最低限制）</Text>
          </View>
          
          <View className="grid grid-cols-3 gap-3 mb-4">
            {presetAmounts.map((item) => (
              <View
                key={item.amount}
                className={`relative p-4 rounded-xl text-center transition-all ${
                  selectedAmount === item.amount && !customAmount
                    ? 'bg-gradient-to-r from-red-600 to-red-500 shadow-lg shadow-red-200'
                    : 'bg-gray-50'
                }`}
                onClick={() => {
                  setSelectedAmount(item.amount)
                  setCustomAmount('')
                }}
              >
                {item.highlight && (
                  <View className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-1 bg-orange-500 text-white text-xs rounded-full">
                    推荐
                  </View>
                )}
                <Text className={`text-xl font-bold ${
                  selectedAmount === item.amount && !customAmount ? 'text-white' : 'text-gray-800'
                }`}
                >
                  {item.label}
                </Text>
                {item.bonus > 0 && (
                  <View className={`mt-1 text-xs ${
                    selectedAmount === item.amount && !customAmount ? 'text-red-100' : 'text-orange-500'
                  }`}
                  >
                    赠 ¥{item.bonus}
                  </View>
                )}
              </View>
            ))}
          </View>

          {/* 自定义金额 */}
          <View className="bg-gray-50 rounded-xl px-4 py-3 mb-4">
            <View className="flex items-center">
              <Text className="text-xl font-bold text-gray-400 mr-2">¥</Text>
              <Input
                className="flex-1 bg-transparent text-xl"
                type="number"
                placeholder="自定义金额"
                value={customAmount}
                onInput={(e) => setCustomAmount(e.detail.value)}
              />
            </View>
          </View>

          {/* 充值优惠 */}
          <View className="bg-gradient-to-r from-orange-50 to-red-50 rounded-xl p-4 mb-4">
            <View className="flex items-center gap-2 mb-3">
              <Gift size={16} color="#f97316" />
              <Text className="font-semibold text-orange-700">充值优惠</Text>
            </View>
            <View className="space-y-2">
              <View className="flex items-center justify-between">
                <View className="flex items-center gap-2">
                  <View className={`w-6 h-6 rounded-full flex items-center justify-center ${
                    getSelectedBonus() >= 2 ? 'bg-orange-500' : 'bg-gray-300'
                  }`}
                  >
                    {getSelectedBonus() >= 2 && <Check size={14} color="#fff" />}
                  </View>
                  <Text className="text-sm text-gray-600">满50元 赠2元代金券</Text>
                </View>
                <Text className={`text-sm ${getSelectedBonus() >= 2 ? 'text-orange-500' : 'text-gray-400'}`}>
                  {getSelectedBonus() >= 2 ? '+¥2' : ''}
                </Text>
              </View>
              <View className="flex items-center justify-between">
                <View className="flex items-center gap-2">
                  <View className={`w-6 h-6 rounded-full flex items-center justify-center ${
                    getSelectedBonus() >= 5 ? 'bg-orange-500' : 'bg-gray-300'
                  }`}
                  >
                    {getSelectedBonus() >= 5 && <Check size={14} color="#fff" />}
                  </View>
                  <Text className="text-sm text-gray-600">满100元 赠5元代金券</Text>
                </View>
                <Text className={`text-sm ${getSelectedBonus() >= 5 ? 'text-orange-500' : 'text-gray-400'}`}>
                  {getSelectedBonus() >= 5 ? '+¥5' : ''}
                </Text>
              </View>
              <View className="flex items-center justify-between">
                <View className="flex items-center gap-2">
                  <View className={`w-6 h-6 rounded-full flex items-center justify-center ${
                    getSelectedBonus() >= 10 ? 'bg-orange-500' : 'bg-gray-300'
                  }`}
                  >
                    {getSelectedBonus() >= 10 && <Check size={14} color="#fff" />}
                  </View>
                  <Text className="text-sm text-gray-600">满200元 赠10元代金券</Text>
                </View>
                <Text className={`text-sm ${getSelectedBonus() >= 10 ? 'text-orange-500' : 'text-gray-400'}`}>
                  {getSelectedBonus() >= 10 ? '+¥10' : ''}
                </Text>
              </View>
            </View>
          </View>

          <Button
            className="w-full bg-gradient-to-r from-red-600 to-red-500"
            size="lg"
            onClick={createRecharge}
            disabled={loading || !!pendingRecord || (!selectedAmount && !customAmount)}
          >
            {loading ? '提交中...' : (
              <>
                立即充值 {getSelectedBonus() > 0 && <Text className="ml-2">赠 ¥{getSelectedBonus()}</Text>}
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* 充值记录 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View className="flex items-center justify-between mb-4">
            <View className="flex items-center gap-2">
              <Clock size={18} color="#6b7280" />
              <Text className="font-semibold text-gray-800">充值记录</Text>
            </View>
            <Text className="text-xs text-gray-500">{records.length} 条记录</Text>
          </View>

          {records.length === 0 ? (
            <View className="flex flex-col items-center justify-center py-8">
              <Wallet size={48} color="#d1d5db" />
              <Text className="block text-center text-gray-500 mt-3">暂无充值记录</Text>
            </View>
          ) : (
            <View className="space-y-3">
              {records.slice(0, 5).map((record) => (
                <View
                  key={record.id}
                  className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0"
                >
                  <View className="flex-1">
                    <View className="flex items-center gap-2">
                      <Text className="font-semibold text-gray-800">充值 ¥{record.amount}</Text>
                      {getBonus(parseInt(record.amount)) > 0 && record.status === 'paid' && (
                        <View className="px-2 py-1 bg-orange-50 rounded-full">
                          <Text className="text-xs text-orange-600">赠 ¥{getBonus(parseInt(record.amount))}</Text>
                        </View>
                      )}
                    </View>
                    <View className="flex items-center gap-2 mt-1">
                      <Clock size={12} color="#9ca3af" />
                      <Text className="text-xs text-gray-500">
                        {formatDate(record.created_at)}
                      </Text>
                    </View>
                  </View>
                  <View className="flex items-center gap-2">
                    {getStatusBadge(record.status)}
                    {record.status === 'pending' && !record.payment_screenshot && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => chooseAndUploadScreenshot(record.id)}
                      >
                        上传
                      </Button>
                    )}
                  </View>
                </View>
              ))}
              {records.length > 5 && (
                <View className="pt-2">
                  <Text className="text-xs text-gray-500 text-center">
                    仅显示最近5条记录
                  </Text>
                </View>
              )}
            </View>
          )}
        </CardContent>
      </Card>
    </View>
  )
}
