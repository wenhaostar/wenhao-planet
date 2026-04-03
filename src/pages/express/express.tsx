import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { Package, User, Phone, ImagePlus, Upload } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Network } from '@/network'

export default function Express() {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [screenshot, setScreenshot] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // 选择图片
  const chooseImage = async () => {
    try {
      const res = await Taro.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera']
      })
      
      const tempFilePath = res.tempFilePaths[0]
      Taro.showToast({ title: '上传中...', icon: 'loading' })
      
      // 上传图片
      const uploadRes = await Network.uploadFile({
        url: '/api/upload',
        filePath: tempFilePath,
        name: 'file'
      })
      
      const data = JSON.parse(uploadRes.data)
      if (data?.data?.url) {
        setScreenshot(data.data.url)
        Taro.showToast({ title: '上传成功', icon: 'success' })
      }
    } catch (error) {
      console.error('上传失败:', error)
      Taro.showToast({ title: '上传失败', icon: 'none' })
    }
  }

  // 提交订单
  const submitOrder = async () => {
    if (!name.trim()) {
      Taro.showToast({ title: '请输入姓名', icon: 'none' })
      return
    }
    if (!phone.trim()) {
      Taro.showToast({ title: '请输入电话', icon: 'none' })
      return
    }
    if (!/^1\d{10}$/.test(phone)) {
      Taro.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }
    if (!screenshot) {
      Taro.showToast({ title: '请上传取件截图', icon: 'none' })
      return
    }

    try {
      setSubmitting(true)
      const userId = Taro.getStorageSync('userId') || 'anonymous'

      const res = await Network.request({
        url: '/api/service-orders',
        method: 'POST',
        data: {
          user_id: userId,
          type: 'express',
          name: name.trim(),
          phone: phone.trim(),
          screenshot_url: screenshot
        }
      })

      if (res.data?.data?.order_id) {
        Taro.showModal({
          title: '提交成功',
          content: '您的代收发快递订单已提交，我们会尽快处理。',
          showCancel: false,
          success: () => {
            Taro.navigateBack()
          }
        })
      }
    } catch (error) {
      console.error('提交失败:', error)
      Taro.showToast({ title: '提交失败', icon: 'none' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      {/* 服务说明 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <View className="flex items-center gap-3 mb-3">
            <View className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
              <Package size={24} color="#dc2626" />
            </View>
            <View>
              <Text className="block text-lg font-semibold">代收发快递</Text>
              <Text className="text-sm text-gray-500">统一收费 2元/件</Text>
            </View>
          </View>
          <View className="bg-orange-50 rounded-lg p-3">
            <Text className="text-sm text-orange-800">
              温馨提示：无论大件小件，统一收费2元/件。请上传快递取件码截图，我们会帮您代取快递并送货上门。
            </Text>
          </View>
        </CardContent>
      </Card>

      {/* 表单 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <Text className="block text-base font-semibold mb-4">填写信息</Text>
          
          {/* 姓名 */}
          <View className="mb-4">
            <View className="flex items-center gap-2 mb-2">
              <User size={16} color="#6b7280" />
              <Text className="text-sm text-gray-600">姓名</Text>
            </View>
            <View className="bg-gray-50 rounded-lg px-4 py-3">
              <Input
                className="w-full bg-transparent"
                placeholder="请输入您的姓名"
                value={name}
                onInput={(e) => setName(e.detail.value)}
              />
            </View>
          </View>

          {/* 电话 */}
          <View className="mb-4">
            <View className="flex items-center gap-2 mb-2">
              <Phone size={16} color="#6b7280" />
              <Text className="text-sm text-gray-600">联系电话</Text>
            </View>
            <View className="bg-gray-50 rounded-lg px-4 py-3">
              <Input
                className="w-full bg-transparent"
                type="number"
                placeholder="请输入手机号码"
                value={phone}
                onInput={(e) => setPhone(e.detail.value)}
                maxlength={11}
              />
            </View>
          </View>

          {/* 取件截图 */}
          <View className="mb-2">
            <View className="flex items-center gap-2 mb-2">
              <ImagePlus size={16} color="#6b7280" />
              <Text className="text-sm text-gray-600">取件截图</Text>
            </View>
            <View className="flex gap-3">
              {screenshot ? (
                <View className="relative">
                  <View 
                    className="w-24 h-24 rounded-lg overflow-hidden bg-gray-100"
                    onClick={chooseImage}
                  >
                    <View className="w-full h-full bg-cover bg-center" style={{ backgroundImage: `url(${screenshot})` }} />
                  </View>
                  <View
                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-600 rounded-full flex items-center justify-center"
                    onClick={() => setScreenshot('')}
                  >
                    <Text className="text-white text-xs">×</Text>
                  </View>
                </View>
              ) : (
                <View
                  className="w-24 h-24 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center"
                  onClick={chooseImage}
                >
                  <Upload size={24} color="#9ca3af" />
                  <Text className="text-xs text-gray-400 mt-1">上传截图</Text>
                </View>
              )}
            </View>
            <Text className="text-xs text-gray-400 mt-2">请上传快递取件码截图</Text>
          </View>
        </CardContent>
      </Card>

      {/* 提交按钮 */}
      <Button
        className="w-full"
        onClick={submitOrder}
        disabled={submitting}
      >
        {submitting ? '提交中...' : '提交订单'}
      </Button>
    </View>
  )
}
