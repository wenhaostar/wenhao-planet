import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect, useRef, useCallback } from 'react'
import { QrCode, Clock, Upload, Check, RefreshCw, CircleAlert, CircleCheck, X, ScanLine } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Network } from '@/network'

interface Order {
  id: string
  order_no: string
  total_amount: string
  status: string
  created_at?: string
}

type PaymentStep = 'scanning' | 'paid' | 'waiting' | 'confirming' | 'success' | 'timeout'

const stepConfig: Record<PaymentStep, { icon: any; title: string; desc: string; color: string }> = {
  scanning: { icon: ScanLine, title: '扫码支付', desc: '请使用微信或支付宝扫码支付', color: '#3b82f6' },
  paid: { icon: Check, title: '已支付', desc: '请等待商家确认收款', color: '#f59e0b' },
  waiting: { icon: Clock, title: '等待商家确认', desc: '商家将在5分钟内确认支付', color: '#f59e0b' },
  confirming: { icon: RefreshCw, title: '正在确认中', desc: '请稍候...', color: '#3b82f6' },
  success: { icon: CircleCheck, title: '支付成功', desc: '订单已确认，感谢您的购买', color: '#22c55e' },
  timeout: { icon: CircleAlert, title: '支付超时', desc: '订单已超时，请重新下单', color: '#ef4444' }
}

export default function Payment() {
  const [order, setOrder] = useState<Order | null>(null)
  const [paymentQrUrl, setPaymentQrUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadedImages, setUploadedImages] = useState<string[]>([])
  const [currentStep, setCurrentStep] = useState<PaymentStep>('scanning')
  const [pollingCount, setPollingCount] = useState(0)
  const [remainingTime, setRemainingTime] = useState(30 * 60) // 30分钟倒计时
  const pollingRef = useRef<any>(null)
  const countdownRef = useRef<any>(null)

  const MAX_POLLING_COUNT = 60 // 最多轮询60次
  const POLLING_INTERVALS = [3000, 3000, 3000, 5000, 5000, 5000, 10000] // 递增轮询间隔

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params
    if (params?.id) {
      loadOrder(params.id)
      loadPaymentQrCode()
    }

    return () => {
      clearAllTimers()
    }
  }, [])

  // 倒计时
  useEffect(() => {
    if (order && order.status === 'pending' && remainingTime > 0) {
      countdownRef.current = setTimeout(() => {
        setRemainingTime(prev => {
          if (prev <= 1) {
            setCurrentStep('timeout')
            clearAllTimers()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }
    return () => {
      if (countdownRef.current) {
        clearTimeout(countdownRef.current)
      }
    }
  }, [order, remainingTime])

  // 轮询支付状态
  useEffect(() => {
    // 在 pending 或 paid_confirm 状态下轮询
    const shouldPoll = order && 
      (order.status === 'pending' || order.status === 'paid_confirm') && 
      currentStep !== 'timeout' && 
      pollingCount < MAX_POLLING_COUNT
    
    if (shouldPoll) {
      const interval = POLLING_INTERVALS[Math.min(pollingCount, POLLING_INTERVALS.length - 1)]
      pollingRef.current = setTimeout(() => {
        checkPaymentStatus()
      }, interval)
    } else if (pollingCount >= MAX_POLLING_COUNT) {
      // 如果用户已点击"已支付"但商家超时未确认，保持在paid状态
      if (currentStep !== 'paid') {
        setCurrentStep('timeout')
      }
    }
    return () => {
      if (pollingRef.current) {
        clearTimeout(pollingRef.current)
      }
    }
  }, [order, pollingCount, currentStep])

  const clearAllTimers = useCallback(() => {
    if (pollingRef.current) {
      clearTimeout(pollingRef.current)
      pollingRef.current = null
    }
    if (countdownRef.current) {
      clearTimeout(countdownRef.current)
      countdownRef.current = null
    }
  }, [])

  const loadOrder = async (orderId: string) => {
    try {
      setLoading(true)
      const res = await Network.request({
        url: `/api/orders/${orderId}`,
        method: 'GET'
      })
      console.log('订单详情响应:', res.data)
      if (res.data?.data) {
        setOrder(res.data.data)
        if (res.data.data.status === 'paid') {
          setCurrentStep('success')
          setTimeout(() => goToSuccess(), 1500)
        } else if (res.data.data.status === 'cancelled') {
          setCurrentStep('timeout')
        } else if (res.data.data.status === 'paid_confirm') {
          // 用户已支付，等待商家确认
          setCurrentStep('paid')
        } else if (res.data.data.payment_screenshots?.length > 0) {
          setUploadedImages(res.data.data.payment_screenshots)
          setCurrentStep('waiting')
        }
        // 计算剩余时间
        if (res.data.data.created_at) {
          const createdAt = new Date(res.data.data.created_at).getTime()
          const elapsed = Math.floor((Date.now() - createdAt) / 1000)
          const remaining = Math.max(0, 30 * 60 - elapsed)
          setRemainingTime(remaining)
        }
      }
    } catch (error) {
      console.error('加载订单失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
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
      const res = await Network.request({
        url: `/api/orders/${order.id}/status`,
        method: 'GET'
      })

      console.log('支付状态查询响应:', res.data)

      if (res.data?.data?.status === 'paid') {
        setCurrentStep('success')
        clearAllTimers()
        setTimeout(() => goToSuccess(), 1500)
      } else if (res.data?.data?.status === 'cancelled') {
        setCurrentStep('timeout')
        clearAllTimers()
      }
    } catch (error) {
      console.error('查询支付状态失败:', error)
    }
  }

  // 用户点击"已支付"按钮
  const confirmPayment = async () => {
    if (!order) return

    try {
      setCurrentStep('paid')
      
      // 更新订单状态为等待商家确认
      const res = await Network.request({
        url: `/api/orders/${order.id}`,
        method: 'PUT',
        data: {
          status: 'paid_confirm'
        }
      })
      
      console.log('确认支付响应:', res.data)
      
      if (res.data?.code === 200) {
        Taro.showToast({ title: '已确认支付，等待商家确认', icon: 'success' })
        // 开始轮询等待商家确认
        setPollingCount(0)
      } else {
        Taro.showToast({ title: res.data?.msg || '操作失败', icon: 'none' })
        setCurrentStep('scanning')
      }
    } catch (error) {
      console.error('确认支付失败:', error)
      Taro.showToast({ title: '操作失败', icon: 'none' })
      setCurrentStep('scanning')
    }
  }

  const chooseAndUploadImage = async () => {
    try {
      const result = await Taro.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera']
      })

      const tempFilePath = result.tempFilePaths[0]
      console.log('选择的图片路径:', tempFilePath)

      setUploading(true)

      const uploadRes = await Network.uploadFile({
        url: '/api/upload/image',
        filePath: tempFilePath,
        name: 'file'
      })

      console.log('上传响应:', uploadRes)

      const data = typeof uploadRes.data === 'string' ? JSON.parse(uploadRes.data) : uploadRes.data
      if (data.code === 200 && data.data?.url) {
        const newImages = [...uploadedImages, data.data.url]
        setUploadedImages(newImages)
        setCurrentStep('waiting')
        Taro.showToast({ title: '上传成功', icon: 'success' })

        // 更新订单支付截图
        await Network.request({
          url: `/api/orders/${order?.id}`,
          method: 'PUT',
          data: {
            payment_screenshots: newImages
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

  const removeImage = async (index: number) => {
    const newImages = uploadedImages.filter((_, i) => i !== index)
    setUploadedImages(newImages)
    
    // 更新订单支付截图
    await Network.request({
      url: `/api/orders/${order?.id}`,
      method: 'PUT',
      data: {
        payment_screenshots: newImages
      }
    })
  }

  const goToSuccess = () => {
    clearAllTimers()
    Taro.redirectTo({
      url: `/pages/success/success?id=${order?.id}`
    })
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const cancelOrder = () => {
    Taro.showModal({
      title: '提示',
      content: '确定要取消订单吗？',
      success: (res) => {
        if (res.confirm) {
          clearAllTimers()
          Taro.switchTab({ url: '/pages/index/index' })
        }
      }
    })
  }

  // 骨架屏
  if (loading) {
    return (
      <View className="min-h-screen bg-gray-50 p-4">
        <Card className="mb-4">
          <CardContent className="p-6">
            <Skeleton className="h-8 w-24 mx-auto mb-2" />
            <Skeleton className="h-10 w-32 mx-auto" />
          </CardContent>
        </Card>
        <Card className="mb-4">
          <CardContent className="p-6">
            <Skeleton className="h-48 w-48 mx-auto rounded-lg" />
          </CardContent>
        </Card>
        <Card className="mb-4">
          <CardContent className="p-4">
            <Skeleton className="h-24 w-full rounded-lg" />
          </CardContent>
        </Card>
      </View>
    )
  }

  if (!order) {
    return (
      <View className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Text className="text-gray-500">订单不存在</Text>
      </View>
    )
  }

  const stepInfo = stepConfig[currentStep]

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      {/* 支付金额 */}
      <Card className="mb-4">
        <CardContent className="p-6 text-center">
          <Text className="block text-sm text-gray-600 mb-2">支付金额</Text>
          <Text className="text-4xl font-bold text-red-600">
            ¥{order.total_amount}
          </Text>
          <View className="flex items-center justify-center gap-1 mt-2">
            <Clock size={14} color={remainingTime < 300 ? '#ef4444' : '#6b7280'} />
            <Text className={`text-sm ${remainingTime < 300 ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
              剩余时间 {formatTime(remainingTime)}
            </Text>
          </View>
        </CardContent>
      </Card>

      {/* 支付状态提示 */}
      <Card className={`mb-4 ${currentStep === 'success' ? 'border-green-500' : currentStep === 'timeout' ? 'border-red-500' : ''}`}>
        <CardContent className="p-4">
          <View className="flex items-center gap-3">
            {currentStep === 'success' ? (
              <CircleCheck size={24} color="#22c55e" />
            ) : currentStep === 'timeout' ? (
              <CircleAlert size={24} color="#ef4444" />
            ) : (
              <stepInfo.icon 
                size={24} 
                color={stepInfo.color} 
                className={currentStep === 'waiting' ? 'animate-spin' : ''} 
              />
            )}
            <View className="flex-1">
              <Text className="font-medium">{stepInfo.title}</Text>
              <Text className="block text-sm text-gray-500">{stepInfo.desc}</Text>
            </View>
          </View>
          
          {currentStep === 'waiting' && (
            <View className="mt-3 pt-3 border-t border-gray-100">
              <View className="flex items-center justify-between mb-2">
                <Text className="text-sm text-gray-600">自动检测进度</Text>
                <Text className="text-sm text-gray-500">
                  {pollingCount}/{MAX_POLLING_COUNT}次
                </Text>
              </View>
              <Progress value={(pollingCount / MAX_POLLING_COUNT) * 100} className="h-2" />
            </View>
          )}
        </CardContent>
      </Card>

      {/* 收款码 */}
      {(currentStep === 'scanning' || currentStep === 'paid') && (
        <Card className="mb-4">
          <CardContent className="p-6">
            <View className="flex flex-col items-center">
              <View className="flex items-center gap-2 mb-4">
                <QrCode size={24} color="#dc2626" />
                <Text className="text-lg font-semibold">扫码支付</Text>
              </View>

              {paymentQrUrl ? (
                <View className="w-56 h-56 bg-white rounded-lg overflow-hidden border-2 border-gray-200">
                  <Image
                    src={paymentQrUrl}
                    className="w-full h-full"
                    mode="aspectFit"
                  />
                </View>
              ) : (
                <View className="w-56 h-56 bg-gray-100 rounded-lg flex items-center justify-center">
                  <QrCode size={64} color="#d1d5db" />
                  <Text className="block text-sm text-gray-500 mt-2">
                    商家暂未设置收款码
                  </Text>
                </View>
              )}

              <Text className="block text-sm text-gray-500 mt-4 text-center">
                扫码支付 ¥{order?.total_amount}{'\n'}
                支付完成后点击下方&quot;已支付&quot;按钮
              </Text>
            </View>
          </CardContent>
        </Card>
      )}

      {/* 等待商家确认 */}
      {currentStep === 'waiting' && (
        <Card className="mb-4 border-yellow-400">
          <CardContent className="p-6 text-center">
            <Clock size={48} color="#f59e0b" className="mx-auto mb-4" />
            <Text className="text-lg font-semibold">等待商家确认</Text>
            <Text className="block text-sm text-gray-500 mt-2">
              请耐心等待，商家确认后订单将自动完成
            </Text>
          </CardContent>
        </Card>
      )}

      {/* 已支付按钮 - 扫码后点击 */}
      {currentStep === 'scanning' && (
        <View className="mb-4">
          <Button 
            className="w-full bg-green-600 hover:bg-green-700" 
            size="lg"
            onClick={confirmPayment}
          >
            <Check size={20} color="#fff" className="mr-2" />
            我已支付完成
          </Button>
          <Text className="block text-xs text-gray-400 text-center mt-2">
            点击前请确保已扫码支付 ¥{order?.total_amount}
          </Text>
        </View>
      )}

      {/* 备用：支付截图上传（可选） */}
      {currentStep === 'scanning' && (
        <Card className="mb-4">
          <CardContent className="p-4">
            <Text className="block text-sm text-gray-500 mb-3 text-center">
              备用：上传支付截图以便商家核实
            </Text>
            <View className="flex flex-col items-center">
              {uploadedImages.length > 0 ? (
                <View className="flex flex-wrap gap-2 justify-center">
                  {uploadedImages.map((url, index) => (
                    <View key={index} className="relative w-16 h-16">
                      <Image
                        src={url}
                        className="w-full h-full rounded-lg"
                        mode="aspectFill"
                      />
                      <View
                        className="absolute -top-1 -right-1 bg-red-500 rounded-full p-1"
                        onClick={() => removeImage(index)}
                      >
                        <X size={12} color="#fff" />
                      </View>
                    </View>
                  ))}
                  {uploadedImages.length < 3 && (
                    <View 
                      className="w-16 h-16 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300 bg-gray-50"
                      onClick={chooseAndUploadImage}
                    >
                      <Upload size={20} color="#9ca3af" />
                    </View>
                  )}
                </View>
              ) : (
                <View 
                  className="w-full py-4 bg-gray-50 rounded-lg flex items-center justify-center"
                  onClick={chooseAndUploadImage}
                >
                  <Upload size={20} color="#9ca3af" className="mr-2" />
                  <Text className="text-sm text-gray-500">
                    {uploading ? '上传中...' : '上传支付截图（可选）'}
                  </Text>
                </View>
              )}
            </View>
          </CardContent>
        </Card>
      )}

      {/* 已支付状态 */}
      {currentStep === 'paid' && (
        <Card className="mb-4">
          <CardContent className="p-4">
            <View className="flex items-center justify-between mb-3">
              <Text className="font-semibold">已上传的支付凭证</Text>
              <Button
                size="sm"
                variant="outline"
                onClick={chooseAndUploadImage}
                disabled={uploading}
              >
                <Upload size={14} color="#3b82f6" className="mr-1" />
                补充截图
              </Button>
            </View>

            {uploadedImages.length > 0 ? (
              <View className="flex flex-wrap gap-2">
                {uploadedImages.map((url, index) => (
                  <View key={index} className="relative w-16 h-16">
                    <Image
                      src={url}
                      className="w-full h-full rounded-lg"
                      mode="aspectFill"
                    />
                    <View
                      className="absolute -top-1 -right-1 bg-red-500 rounded-full p-1"
                      onClick={() => removeImage(index)}
                    >
                      <X size={12} color="#fff" />
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <Text className="block text-sm text-gray-400 text-center py-2">
                暂无支付截图
              </Text>
            )}
          </CardContent>
        </Card>
      )}

      {/* 操作按钮 */}
      <View className="flex gap-3">
        {currentStep === 'timeout' ? (
          <>
            <Button variant="outline" className="flex-1" onClick={() => Taro.switchTab({ url: '/pages/index/index' })}>
              返回首页
            </Button>
            <Button className="flex-1" onClick={() => Taro.navigateTo({ url: '/pages/orders/orders' })}>
              查看订单
            </Button>
          </>
        ) : currentStep === 'success' ? (
          <Button className="w-full" onClick={goToSuccess}>
            查看订单详情
          </Button>
        ) : (
          <>
            <Button variant="outline" className="flex-1" onClick={cancelOrder}>
              取消订单
            </Button>
            <Button 
              className="flex-1" 
              onClick={() => {
                setPollingCount(0)
                checkPaymentStatus()
              }}
            >
              <RefreshCw size={16} color="#fff" className="mr-2" />
              刷新状态
            </Button>
          </>
        )}
      </View>
    </View>
  )
}
