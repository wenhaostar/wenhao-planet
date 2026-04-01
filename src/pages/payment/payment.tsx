import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect, useRef } from 'react'
import { QrCode, Clock, Upload, Check } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { Network } from '@/network'

interface Order {
  id: string
  order_no: string
  total_amount: string
  status: string
}

export default function Payment() {
  const [order, setOrder] = useState<Order | null>(null)
  const [paymentQrUrl, setPaymentQrUrl] = useState('')
  const [pollingCount, setPollingCount] = useState(0)
  const [progress, setProgress] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [uploadedImages, setUploadedImages] = useState<string[]>([])
  const pollingRef = useRef<any>(null)

  const MAX_POLLING_COUNT = 60 // 最多轮询60次（5分钟）

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params
    if (params?.id) {
      loadOrder(params.id)
      loadPaymentQrCode()
    }

    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (order && order.status === 'pending' && pollingCount < MAX_POLLING_COUNT) {
      pollingRef.current = setTimeout(() => {
        checkPaymentStatus()
      }, 5000)
    }
  }, [order, pollingCount])

  const loadOrder = async (orderId: string) => {
    try {
      const res = await Network.request({
        url: `/api/orders/${orderId}`,
        method: 'GET'
      })
      console.log('订单详情响应:', res.data)
      if (res.data?.data) {
        setOrder(res.data.data)
        if (res.data.data.status === 'paid') {
          goToSuccess()
        }
      }
    } catch (error) {
      console.error('加载订单失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    }
  }

  const loadPaymentQrCode = async () => {
    try {
      const res = await Network.request({
        url: '/api/merchant/payment-qr',
        method: 'GET'
      })
      console.log('收款码响应:', res.data)
      if (res.data?.data?.qr_code_url) {
        setPaymentQrUrl(res.data.data.qr_code_url)
      }
    } catch (error) {
      console.error('加载收款码失败:', error)
    }
  }

  const checkPaymentStatus = async () => {
    if (!order) return

    try {
      setPollingCount(prev => prev + 1)
      setProgress((pollingCount / MAX_POLLING_COUNT) * 100)

      const res = await Network.request({
        url: `/api/orders/${order.id}/status`,
        method: 'GET'
      })

      console.log('支付状态查询响应:', res.data)

      if (res.data?.data?.status === 'paid') {
        goToSuccess()
      }
    } catch (error) {
      console.error('查询支付状态失败:', error)
    }
  }

  const chooseAndUploadImage = async () => {
    try {
      // 选择图片
      const result = await Taro.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera']
      })

      const tempFilePath = result.tempFilePaths[0]
      console.log('选择的图片路径:', tempFilePath)

      setUploading(true)

      // 上传图片
      const uploadRes = await Network.uploadFile({
        url: '/api/upload/image',
        filePath: tempFilePath,
        name: 'file'
      })

      console.log('上传响应:', uploadRes)

      const data = typeof uploadRes.data === 'string' ? JSON.parse(uploadRes.data) : uploadRes.data
      if (data.code === 200 && data.data?.url) {
        setUploadedImages(prev => [...prev, data.data.url])
        Taro.showToast({ title: '上传成功', icon: 'success' })

        // 更新订单支付截图
        await Network.request({
          url: `/api/orders/${order?.id}`,
          method: 'PUT',
          data: {
            payment_screenshots: [...uploadedImages, data.data.url]
          }
        })
      } else {
        throw new Error(data.msg || '上传失败')
      }
    } catch (error: any) {
      console.error('上传支付截图失败:', error)
      Taro.showToast({ 
        title: error.message || '上传失败', 
        icon: 'none' 
      })
    } finally {
      setUploading(false)
    }
  }

  const goToSuccess = () => {
    if (pollingRef.current) {
      clearTimeout(pollingRef.current)
    }
    Taro.redirectTo({
      url: `/pages/success/success?id=${order?.id}`
    })
  }

  const cancelOrder = () => {
    Taro.showModal({
      title: '提示',
      content: '是否取消订单？',
      success: (res) => {
        if (res.confirm) {
          Taro.switchTab({ url: '/pages/index/index' })
        }
      }
    })
  }

  if (!order) {
    return (
      <View className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Text className="text-gray-500">加载中...</Text>
      </View>
    )
  }

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      {/* 支付金额 */}
      <Card className="mb-4">
        <CardContent className="p-6 text-center">
          <Text className="block text-sm text-gray-600 mb-2">支付金额</Text>
          <Text className="text-4xl font-bold text-red-600">
            ¥{order.total_amount}
          </Text>
        </CardContent>
      </Card>

      {/* 收款码 */}
      <Card className="mb-4">
        <CardContent className="p-6">
          <View className="flex flex-col items-center">
            <View className="flex items-center gap-2 mb-4">
              <QrCode size={24} color="#dc2626" />
              <Text className="text-lg font-semibold">扫码支付</Text>
            </View>

            {paymentQrUrl ? (
              <View className="w-48 h-48 bg-gray-100 rounded-lg overflow-hidden">
                <Image
                  src={paymentQrUrl}
                  className="w-full h-full"
                  mode="aspectFit"
                />
              </View>
            ) : (
              <View className="w-48 h-48 bg-gray-100 rounded-lg flex items-center justify-center">
                <QrCode size={64} color="#d1d5db" />
              </View>
            )}

            <Text className="block text-sm text-gray-500 mt-4">
              请使用微信或支付宝扫码支付
            </Text>
          </View>
        </CardContent>
      </Card>

      {/* 支付截图上传 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <View className="flex items-center justify-between mb-3">
            <Text className="font-semibold">支付截图</Text>
            <Button
              size="sm"
              onClick={chooseAndUploadImage}
              disabled={uploading}
            >
              {uploading ? '上传中...' : '上传截图'}
            </Button>
          </View>

          {uploadedImages.length > 0 ? (
            <View className="grid grid-cols-3 gap-2">
              {uploadedImages.map((url, index) => (
                <View key={index} className="relative aspect-square bg-gray-100 rounded-lg overflow-hidden">
                  <Image
                    src={url}
                    className="w-full h-full"
                    mode="aspectFill"
                  />
                  <View className="absolute top-1 right-1 bg-green-500 rounded-full p-1">
                    <Check size={12} color="#fff" />
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View 
              className="flex flex-col items-center justify-center py-6 bg-gray-50 rounded-lg"
              onClick={chooseAndUploadImage}
            >
              <Upload size={32} color="#9ca3af" />
              <Text className="block text-sm text-gray-500 mt-2">
                点击上传支付截图
              </Text>
            </View>
          )}
        </CardContent>
      </Card>

      {/* 轮询进度 */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <View className="flex items-center justify-between mb-2">
            <View className="flex items-center gap-2">
              <Clock size={16} color="#6b7280" />
              <Text className="text-sm text-gray-600">支付状态检测中</Text>
            </View>
            <Text className="text-sm text-gray-500">
              {pollingCount}/{MAX_POLLING_COUNT}
            </Text>
          </View>
          <Progress value={progress} className="h-2" />
        </CardContent>
      </Card>

      {/* 操作按钮 */}
      <View className="flex gap-3">
        <Button variant="outline" className="flex-1" onClick={cancelOrder}>
          取消订单
        </Button>
        <Button className="flex-1" onClick={checkPaymentStatus}>
          已支付，立即查询
        </Button>
      </View>
    </View>
  )
}
