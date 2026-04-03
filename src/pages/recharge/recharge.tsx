import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Wallet, Clock } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Network } from '@/network'

interface Balance {
  balance: string
  total_recharged: string
}

interface RechargeRecord {
  id: string
  amount: string
  status: string
  payment_screenshot: string
  created_at: string
}

const presetAmounts = [10, 20, 50, 100, 200]

export default function Recharge() {
  const [balance, setBalance] = useState<Balance | null>(null)
  const [records, setRecords] = useState<RechargeRecord[]>([])
  const [selectedAmount, setSelectedAmount] = useState<number>(10)
  const [customAmount, setCustomAmount] = useState('')
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [pendingRecord, setPendingRecord] = useState<RechargeRecord | null>(null)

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
        // 找到待支付的记录
        const pending = res.data.data.find((r: RechargeRecord) => r.status === 'pending')
        if (pending) {
          setPendingRecord(pending)
        }
      }
    } catch (error) {
      console.error('加载充值记录失败:', error)
    }
  }

  const createRecharge = async () => {
    const amount = customAmount ? parseInt(customAmount) : selectedAmount
    
    if (amount <= 0) {
      Taro.showToast({ title: '充值金额必须大于0', icon: 'none' })
      return
    }

    try {
      setLoading(true)
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      
      const res = await Network.request({
        url: '/api/balance/recharge',
        method: 'POST',
        data: {
          user_id: userId,
          amount
        }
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

      // 上传图片
      const uploadRes = await Network.uploadFile({
        url: '/api/upload/image',
        filePath: tempFilePath,
        name: 'file'
      })

      const data = typeof uploadRes.data === 'string' ? JSON.parse(uploadRes.data) : uploadRes.data
      
      if (data.code === 200 && data.data?.url) {
        // 更新充值记录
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

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      {/* 余额卡片 */}
      <Card className="mb-4">
        <CardContent className="p-6">
          <View className="flex items-center gap-3 mb-4">
            <Wallet size={32} color="#dc2626" />
            <Text className="text-lg font-semibold">我的余额</Text>
          </View>
          <Text className="text-4xl font-bold text-red-600">
            ¥{balance?.balance || '0.00'}
          </Text>
          <Text className="block text-sm text-gray-500 mt-2">
            累计充值: ¥{balance?.total_recharged || '0.00'}
          </Text>
        </CardContent>
      </Card>

      {/* 待处理的充值 */}
      {pendingRecord && (
        <Card className="mb-4 border-2 border-orange-300">
          <CardContent className="p-4">
            <View className="flex items-center justify-between mb-3">
              <Text className="font-semibold text-orange-600">待处理充值</Text>
              {getStatusBadge(pendingRecord.status)}
            </View>
            <Text className="text-2xl font-bold text-red-600 mb-3">
              ¥{pendingRecord.amount}
            </Text>
            <Button
              className="w-full"
              onClick={() => chooseAndUploadScreenshot(pendingRecord.id)}
              disabled={uploading}
            >
              {uploading ? '上传中...' : '上传支付截图'}
            </Button>
            {pendingRecord.payment_screenshot && (
              <View className="mt-3">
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
      <Card className="mb-4">
        <CardContent className="p-4">
          <Text className="font-semibold mb-3">充值金额（无最低限制）</Text>
          
          <View className="grid grid-cols-3 gap-2 mb-3">
            {presetAmounts.map((amount) => (
              <View
                key={amount}
                className={`py-3 rounded-lg text-center ${
                  selectedAmount === amount && !customAmount
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-100 text-gray-700'
                }`}
                onClick={() => {
                  setSelectedAmount(amount)
                  setCustomAmount('')
                }}
              >
                <Text className={selectedAmount === amount && !customAmount ? 'text-white font-semibold' : ''}>
                  ¥{amount}
                </Text>
              </View>
            ))}
          </View>

          <View className="bg-gray-50 rounded-lg px-4 py-3">
            <Input
              className="bg-transparent w-full"
              type="number"
              placeholder="或输入自定义金额"
              value={customAmount}
              onInput={(e) => setCustomAmount(e.detail.value)}
            />
          </View>

          {/* 充值优惠提示 */}
          <View className="mt-3 bg-orange-50 rounded-lg p-3">
            <Text className="text-sm text-orange-600 block">
              充值满50元，赠送2元无门槛代金券
            </Text>
            <Text className="text-sm text-orange-600 block mt-1">
              充值满100元，赠送5元无门槛代金券
            </Text>
          </View>

          <Button
            className="w-full mt-4"
            onClick={createRecharge}
            disabled={loading || !!pendingRecord}
          >
            {loading ? '提交中...' : '立即充值'}
          </Button>
        </CardContent>
      </Card>

      {/* 充值记录 */}
      <Card>
        <CardContent className="p-4">
          <View className="flex items-center gap-2 mb-3">
            <Clock size={20} color="#6b7280" />
            <Text className="font-semibold">充值记录</Text>
          </View>

          {records.length === 0 ? (
            <Text className="block text-center text-gray-500 py-4">暂无记录</Text>
          ) : (
            <View className="space-y-3">
              {records.map((record) => (
                <View
                  key={record.id}
                  className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0"
                >
                  <View className="flex-1">
                    <Text className="font-medium">充值 ¥{record.amount}</Text>
                    <Text className="text-xs text-gray-500">
                      {new Date(record.created_at).toLocaleString('zh-CN')}
                    </Text>
                  </View>
                  <View className="flex items-center gap-2">
                    {getStatusBadge(record.status)}
                    {record.status === 'pending' && !record.payment_screenshot && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => chooseAndUploadScreenshot(record.id)}
                      >
                        上传截图
                      </Button>
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}
        </CardContent>
      </Card>
    </View>
  )
}
