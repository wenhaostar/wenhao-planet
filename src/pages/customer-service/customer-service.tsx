import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { MessageCircle, Clock, FileText, ChevronRight, PhoneCall, Headphones } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

const SERVICE_PHONE = '16692936393'
const SERVICE_TIME = '9:00 - 22:00'

export default function CustomerService() {
  // 拨打电话
  const makePhoneCall = () => {
    Taro.makePhoneCall({
      phoneNumber: SERVICE_PHONE,
      fail: (err) => {
        console.error('拨打电话失败:', err)
        Taro.showToast({ title: '拨打失败', icon: 'none' })
      }
    })
  }

  // 在线客服
  const goToChat = () => {
    Taro.navigateTo({ url: '/pages/customer-chat/customer-chat' })
  }

  // 常见问题
  const faqs = [
    {
      question: '如何查看订单状态？',
      answer: '进入"我的"页面，点击"我的订单"即可查看所有订单状态。'
    },
    {
      question: '如何申请退款？',
      answer: '在订单详情页面，点击"申请退款"，填写退款原因后提交即可。'
    },
    {
      question: '优惠券如何使用？',
      answer: '在确认订单页面，点击"优惠券"选择可用的优惠券即可抵扣。'
    },
    {
      question: '次日达商品什么时候配送？',
      answer: '次日达商品（水果、早餐）需提前一天下单，第二天中午12点左右配送到您手上。'
    },
    {
      question: '运费如何计算？',
      answer: '零食/饮品/水果/早餐满20元免运费，代收发快递按重量计费，外卖代取固定3元。'
    }
  ]

  const showFaq = (question: string, answer: string) => {
    Taro.showModal({
      title: question,
      content: answer,
      showCancel: false,
      confirmText: '我知道了'
    })
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 客服信息卡片 */}
      <Card className="m-4">
        <CardContent className="p-6">
          <View className="flex flex-col items-center">
            <View className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center mb-4">
              <Headphones size={40} color="#dc2626" />
            </View>
            <Text className="text-xl font-bold mb-2">文皓星球客服中心</Text>
            <Text className="text-sm text-gray-500">随时为您服务</Text>
          </View>

          <View className="mt-6 space-y-3">
            {/* 在线客服 */}
            <Button className="w-full" onClick={goToChat}>
              <View className="flex items-center justify-center gap-2">
                <MessageCircle size={20} color="#fff" />
                <Text className="text-white">在线客服</Text>
              </View>
            </Button>

            {/* 电话客服 */}
            <Button variant="outline" className="w-full" onClick={makePhoneCall}>
              <View className="flex items-center justify-center gap-2">
                <PhoneCall size={20} color="#dc2626" />
                <Text className="text-red-600">电话客服: {SERVICE_PHONE}</Text>
              </View>
            </Button>
          </View>
        </CardContent>
      </Card>

      {/* 服务时间 */}
      <Card className="mx-4 mb-4">
        <CardContent className="p-4">
          <View className="flex items-center gap-3">
            <View className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <Clock size={20} color="#3b82f6" />
            </View>
            <View>
              <Text className="font-medium">服务时间</Text>
              <Text className="text-sm text-gray-500">每天 {SERVICE_TIME}</Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 快捷功能 */}
      <Card className="mx-4 mb-4">
        <CardContent className="p-0">
          <View
            className="flex items-center justify-between p-4 border-b border-gray-100"
            onClick={() => Taro.navigateTo({ url: '/pages/orders/orders' })}
          >
            <View className="flex items-center gap-3">
              <View className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center">
                <FileText size={18} color="#f97316" />
              </View>
              <Text>我的订单</Text>
            </View>
            <ChevronRight size={18} color="#9ca3af" />
          </View>

          <View
            className="flex items-center justify-between p-4"
            onClick={() => Taro.navigateTo({ url: '/pages/coupons/coupons' })}
          >
            <View className="flex items-center gap-3">
              <View className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                <FileText size={18} color="#22c55e" />
              </View>
              <Text>我的优惠券</Text>
            </View>
            <ChevronRight size={18} color="#9ca3af" />
          </View>
        </CardContent>
      </Card>

      {/* 常见问题 */}
      <Card className="mx-4 mb-4">
        <CardContent className="p-4">
          <View className="flex items-center gap-2 mb-4">
            <MessageCircle size={20} color="#dc2626" />
            <Text className="font-semibold">常见问题</Text>
          </View>
          
          <View className="space-y-3">
            {faqs.map((faq, index) => (
              <View
                key={index}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                onClick={() => showFaq(faq.question, faq.answer)}
              >
                <Text className="text-sm flex-1">{faq.question}</Text>
                <ChevronRight size={16} color="#9ca3af" />
              </View>
            ))}
          </View>
        </CardContent>
      </Card>

      {/* 联系方式提示 */}
      <View className="px-4 py-6 text-center">
        <Text className="text-xs text-gray-400">
          如有紧急问题，请直接拨打客服电话
        </Text>
        <Text 
          className="text-sm text-red-600 mt-1"
          onClick={makePhoneCall}
        >
          {SERVICE_PHONE}
        </Text>
      </View>
    </View>
  )
}
