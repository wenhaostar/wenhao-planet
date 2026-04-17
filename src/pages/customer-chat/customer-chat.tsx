import { View, Text, ScrollView } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect, useRef } from 'react'
import { Send, Phone, Headphones } from 'lucide-react-taro'
import { Input } from '@/components/ui/input'
import { Network } from '@/network'

const SERVICE_PHONE = '16692936393'

interface Message {
  id: string
  type: 'user' | 'service'
  content: string
  time: string
}

export default function CustomerChat() {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputText, setInputText] = useState('')
  const [sending, setSending] = useState(false)
  const scrollViewRef = useRef<string>('')

  useEffect(() => {
    loadMessages()
  }, [])

  // 页面显示时刷新
  Taro.useDidShow(() => {
    loadMessages()
  })

  // 加载消息记录
  const loadMessages = async () => {
    try {
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      const res = await Network.request({
        url: '/api/customer-messages',
        method: 'GET',
        data: { user_id: userId }
      })

      if (res.data?.data) {
        setMessages(res.data.data)
        scrollToBottom()
      }
    } catch (error) {
      console.error('加载消息失败:', error)
      // 显示欢迎消息
      setMessages([
        {
          id: '1',
          type: 'service',
          content: '您好，欢迎来到文皓星球客服中心！请问有什么可以帮您？',
          time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
        }
      ])
    }
  }

  // 滚动到底部
  const scrollToBottom = () => {
    const id = `msg-${Date.now()}`
    scrollViewRef.current = id
  }

  // 发送消息
  const sendMessage = async () => {
    if (!inputText.trim() || sending) return

    const text = inputText.trim()
    setInputText('')
    setSending(true)

    // 添加用户消息
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      type: 'user',
      content: text,
      time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    }
    setMessages(prev => [...prev, userMessage])
    scrollToBottom()

    try {
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      
      await Network.request({
        url: '/api/customer-messages',
        method: 'POST',
        data: {
          user_id: userId,
          type: 'user',
          content: text
        }
      })

      // 模拟客服自动回复
      setTimeout(() => {
        const autoReply = getAutoReply(text)
        const serviceMessage: Message = {
          id: `service-${Date.now()}`,
          type: 'service',
          content: autoReply,
          time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
        }
        setMessages(prev => [...prev, serviceMessage])
        scrollToBottom()
      }, 1000)
    } catch (error) {
      console.error('发送消息失败:', error)
      Taro.showToast({ title: '发送失败', icon: 'none' })
    } finally {
      setSending(false)
    }
  }

  // 自动回复
  const getAutoReply = (text: string): string => {
    const lowerText = text.toLowerCase()
    
    if (lowerText.includes('订单') || lowerText.includes('物流')) {
      return '您可以在"我的订单"中查看订单状态和物流信息。如有其他问题，请详细描述，我们会尽快为您处理。'
    }
    if (lowerText.includes('退款') || lowerText.includes('退货')) {
      return '退款申请可在订单详情页提交，审核通过后1-3个工作日内原路退回。如有疑问请拨打客服电话：16692936393'
    }
    if (lowerText.includes('优惠券') || lowerText.includes('折扣')) {
      return '优惠券可在"我的优惠券"中查看，下单时在确认订单页面选择使用。新用户登录即送3元无门槛优惠券哦！'
    }
    if (lowerText.includes('运费') || lowerText.includes('配送')) {
      return '零食/饮品/水果/早餐满20元免运费；代收发快递五斤以下1元，五斤以上3元，大件5元；外卖代取固定3元。'
    }
    if (lowerText.includes('次日达') || lowerText.includes('水果') || lowerText.includes('早餐')) {
      return '水果和早餐属于次日达商品，需提前一天下单，第二天中午12点左右送达。'
    }
    if (lowerText.includes('电话') || lowerText.includes('人工')) {
      return '人工客服电话：16692936393（9:00-22:00），如需人工服务请直接拨打。'
    }
    
    return '感谢您的咨询！客服人员会尽快回复您。如需紧急帮助，请拨打客服电话：16692936393'
  }

  // 拨打电话
  const makePhoneCall = () => {
    Taro.makePhoneCall({
      phoneNumber: SERVICE_PHONE,
      fail: () => {
        Taro.showToast({ title: '拨打失败', icon: 'none' })
      }
    })
  }

  return (
    <View className="min-h-screen bg-gray-50 flex flex-col">
      {/* 顶部提示 */}
      <View className="bg-blue-50 px-4 py-2">
        <View className="flex items-center justify-center gap-2">
          <Headphones size={16} color="#3b82f6" />
          <Text className="text-sm text-blue-600">客服在线 · 服务时间 9:00-22:00</Text>
        </View>
      </View>

      {/* 消息列表 */}
      <ScrollView 
        className="flex-1 px-4 py-3"
        scrollY
        scrollIntoView={scrollViewRef.current}
        scrollWithAnimation
      >
        {messages.map((msg) => (
          <View 
            key={msg.id} 
            className={`flex mb-4 ${msg.type === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
          >
            {/* 头像 */}
            {msg.type === 'service' ? (
              <View className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <Headphones size={20} color="#dc2626" />
              </View>
            ) : (
              <View className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                <Text className="text-sm">我</Text>
              </View>
            )}

            {/* 消息内容 */}
            <View className={`max-w-[70%] ${msg.type === 'user' ? 'mr-2' : 'ml-2'}`}>
              <View
                className={`rounded-2xl px-4 py-3 ${
                  msg.type === 'user'
                    ? 'bg-red-600 text-white'
                    : 'bg-white'
                }`}
              >
                <Text className={`text-sm ${msg.type === 'user' ? 'text-white' : 'text-gray-800'}`}>
                  {msg.content}
                </Text>
              </View>
              <Text className={`text-xs text-gray-400 mt-1 ${msg.type === 'user' ? 'text-right' : 'text-left'}`}>
                {msg.time}
              </Text>
            </View>
          </View>
        ))}

        {/* 快捷回复 */}
        {messages.length <= 2 && (
          <View className="my-4">
            <Text className="text-xs text-gray-400 mb-2">快捷问题</Text>
            <View className="flex flex-wrap gap-2">
              {['订单查询', '退款问题', '优惠券使用', '运费咨询', '人工客服'].map((text) => (
                <View
                  key={text}
                  className="px-3 py-1 bg-white rounded-full border border-gray-200"
                  onClick={() => {
                    setInputText(text)
                    sendMessage()
                  }}
                >
                  <Text className="text-sm text-gray-600">{text}</Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* 拨打电话按钮 */}
      <View className="px-4 py-2 bg-white border-t border-gray-100">
        <View 
          className="flex items-center justify-center gap-2 py-2"
          onClick={makePhoneCall}
        >
          <Phone size={16} color="#dc2626" />
          <Text className="text-sm text-red-600">拨打客服电话: {SERVICE_PHONE}</Text>
        </View>
      </View>

      {/* 输入框 */}
      <View className="bg-white px-4 py-3 border-t border-gray-200" style={{ marginBottom: '20px' }}>
        <View className="flex items-center gap-2">
          <View className="flex-1 bg-gray-100 rounded-full px-4 py-2">
            <Input
              className="w-full bg-transparent text-sm"
              placeholder="请输入您的问题..."
              value={inputText}
              onInput={(e) => setInputText(e.detail.value)}
              onConfirm={sendMessage}
            />
          </View>
          <View
            className={`w-10 h-10 rounded-full flex items-center justify-center ${
              inputText.trim() ? 'bg-red-600' : 'bg-gray-300'
            }`}
            onClick={sendMessage}
          >
            <Send size={18} color="#fff" />
          </View>
        </View>
      </View>
    </View>
  )
}
