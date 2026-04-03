import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { MessageSquare, Clock, Gift } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Network } from '@/network'

interface Suggestion {
  id: string
  content: string
  contact?: string
  status: string
  reward_given: boolean
  admin_reply?: string
  created_at: string
}

export default function Suggestions() {
  const [content, setContent] = useState('')
  const [contact, setContact] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [mySuggestions, setMySuggestions] = useState<Suggestion[]>([])

  useEffect(() => {
    loadMySuggestions()
  }, [])

  const loadMySuggestions = async () => {
    try {
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      const res = await Network.request({
        url: '/api/suggestions',
        method: 'GET',
        data: { user_id: userId }
      })
      
      if (res.data?.data) {
        setMySuggestions(res.data.data)
      }
    } catch (error) {
      console.error('加载意见失败:', error)
    }
  }

  const submitSuggestion = async () => {
    if (!content.trim()) {
      Taro.showToast({ title: '请输入意见内容', icon: 'none' })
      return
    }

    try {
      setSubmitting(true)
      const userId = Taro.getStorageSync('userId') || 'anonymous'

      const res = await Network.request({
        url: '/api/suggestions',
        method: 'POST',
        data: {
          user_id: userId,
          content: content.trim(),
          contact: contact.trim() || undefined
        }
      })

      if (res.data?.code === 200) {
        Taro.showToast({ title: '提交成功', icon: 'success' })
        setContent('')
        setContact('')
        loadMySuggestions()
      }
    } catch (error) {
      console.error('提交意见失败:', error)
      Taro.showToast({ title: '提交失败', icon: 'none' })
    } finally {
      setSubmitting(false)
    }
  }

  const getStatusBadge = (status: string, rewardGiven: boolean) => {
    if (rewardGiven) {
      return <Badge className="bg-green-600">已发放奖励</Badge>
    }
    
    const config: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' }> = {
      pending: { label: '待审核', variant: 'secondary' },
      adopted: { label: '已采纳', variant: 'default' },
      rejected: { label: '未采纳', variant: 'destructive' }
    }
    const { label, variant } = config[status] || { label: status, variant: 'secondary' }
    return <Badge variant={variant}>{label}</Badge>
  }

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      {/* 提交意见卡片 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <View className="flex items-center gap-3 mb-4">
            <View className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
              <MessageSquare size={20} color="#dc2626" />
            </View>
            <View>
              <Text className="block font-semibold">意见反馈</Text>
              <Text className="text-sm text-gray-500">您的宝贵意见对我们很重要</Text>
            </View>
          </View>

          {/* 奖励说明 */}
          <View className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-lg p-3 mb-4 border border-orange-200">
            <View className="flex items-center gap-2">
              <Gift size={18} color="#f59e0b" />
              <Text className="text-sm text-orange-700 font-medium">
                意见一经采用，赠送2元无门槛代金券
              </Text>
            </View>
          </View>

          {/* 意见内容 */}
          <View className="mb-4">
            <Text className="block text-sm text-gray-600 mb-2">意见内容 *</Text>
            <View className="bg-gray-50 rounded-2xl p-4">
              <Textarea
                style={{ width: '100%', minHeight: '120px', backgroundColor: 'transparent' }}
                placeholder="请详细描述您的意见或建议..."
                value={content}
                onInput={(e) => setContent(e.detail.value)}
                maxlength={500}
              />
            </View>
            <Text className="text-xs text-gray-400 mt-1">{content.length}/500</Text>
          </View>

          {/* 联系方式 */}
          <View className="mb-4">
            <Text className="block text-sm text-gray-600 mb-2">联系方式（选填）</Text>
            <View className="bg-gray-50 rounded-lg px-4 py-3">
              <Input
                className="w-full bg-transparent"
                placeholder="手机号或微信号，方便我们联系您"
                value={contact}
                onInput={(e) => setContact(e.detail.value)}
              />
            </View>
          </View>

          <Button
            className="w-full"
            onClick={submitSuggestion}
            disabled={submitting}
          >
            {submitting ? '提交中...' : '提交意见'}
          </Button>
        </CardContent>
      </Card>

      {/* 我的意见 */}
      <Card>
        <CardContent className="p-4">
          <View className="flex items-center gap-2 mb-4">
            <Clock size={20} color="#6b7280" />
            <Text className="font-semibold">我的意见</Text>
          </View>

          {mySuggestions.length === 0 ? (
            <View className="text-center py-8">
              <Text className="text-gray-400">暂无意见记录</Text>
            </View>
          ) : (
            <View className="space-y-3">
              {mySuggestions.map((item) => (
                <View
                  key={item.id}
                  className="bg-gray-50 rounded-lg p-3"
                >
                  <View className="flex items-start justify-between mb-2">
                    <Text className="flex-1 text-sm text-gray-700">{item.content}</Text>
                    {getStatusBadge(item.status, item.reward_given)}
                  </View>
                  <Text className="text-xs text-gray-400">
                    {new Date(item.created_at).toLocaleString('zh-CN')}
                  </Text>
                  {item.admin_reply && (
                    <View className="mt-2 bg-blue-50 rounded-lg p-2">
                      <Text className="text-xs text-blue-600">回复：{item.admin_reply}</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}
        </CardContent>
      </Card>
    </View>
  )
}
