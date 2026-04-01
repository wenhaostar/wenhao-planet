import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { Phone, MessageCircle, User, Shield } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Network } from '@/network'

export default function Login() {
  const [loginType, setLoginType] = useState<'phone' | 'wechat'>('phone')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [countdown, setCountdown] = useState(0)
  const [loading, setLoading] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [phoneError, setPhoneError] = useState('')
  const [codeError, setCodeError] = useState('')
  
  // 微信授权信息
  const [wechatAvatar, setWechatAvatar] = useState('')
  const [wechatNickname, setWechatNickname] = useState('')

  // 验证手机号格式
  const validatePhone = (value: string) => {
    if (!value) {
      setPhoneError('请输入手机号')
      return false
    }
    if (!/^1[3-9]\d{9}$/.test(value)) {
      setPhoneError('请输入正确的手机号')
      return false
    }
    setPhoneError('')
    return true
  }

  // 验证验证码格式
  const validateCode = (value: string) => {
    if (!value) {
      setCodeError('请输入验证码')
      return false
    }
    if (value.length !== 6) {
      setCodeError('验证码为6位数字')
      return false
    }
    setCodeError('')
    return true
  }

  const sendCode = async () => {
    if (!validatePhone(phone)) return
    if (countdown > 0) return

    try {
      setLoading(true)
      const res = await Network.request({
        url: '/api/users/send-code',
        method: 'POST',
        data: { phone }
      })

      if (res.data?.code === 200) {
        Taro.showToast({ title: '验证码已发送', icon: 'success' })
        setCountdown(60)
        const timer = setInterval(() => {
          setCountdown(prev => {
            if (prev <= 1) {
              clearInterval(timer)
              return 0
            }
            return prev - 1
          })
        }, 1000)
      } else {
        Taro.showToast({ title: res.data?.msg || '发送失败', icon: 'none' })
      }
    } catch (error) {
      console.error('发送验证码失败:', error)
      Taro.showToast({ title: '发送失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const handlePhoneLogin = async () => {
    if (!agreed) {
      Taro.showToast({ title: '请先同意用户协议', icon: 'none' })
      return
    }

    const isPhoneValid = validatePhone(phone)
    const isCodeValid = validateCode(code)

    if (!isPhoneValid || !isCodeValid) return

    try {
      setLoading(true)
      const res = await Network.request({
        url: '/api/users/login/phone',
        method: 'POST',
        data: { phone, code }
      })

      console.log('登录响应:', res.data)

      if (res.data?.code === 200 && res.data?.data) {
        const user = res.data.data
        Taro.setStorageSync('userId', user.id)
        Taro.setStorageSync('userInfo', {
          nickname: user.nickname || '用户',
          avatar: user.avatar || '',
          phone: user.phone
        })
        Taro.setStorageSync('isLoggedIn', true)
        
        Taro.showToast({ title: '登录成功', icon: 'success' })
        setTimeout(() => {
          Taro.switchTab({ url: '/pages/profile/profile' })
        }, 1000)
      } else {
        Taro.showToast({ title: res.data?.msg || '登录失败', icon: 'none' })
      }
    } catch (error) {
      console.error('登录失败:', error)
      Taro.showToast({ title: '登录失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  // 获取微信昵称
  const onInputNickname = (e: any) => {
    const { value } = e.detail
    setWechatNickname(value)
  }

  const handleWechatLogin = async () => {
    if (!agreed) {
      Taro.showToast({ title: '请先同意用户协议', icon: 'none' })
      return
    }

    // H5端提示
    if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP) {
      Taro.showToast({ title: '请在微信小程序中使用微信登录', icon: 'none' })
      return
    }

    // 检查是否已授权头像和昵称
    if (!wechatAvatar || !wechatNickname) {
      Taro.showToast({ title: '请先授权头像和昵称', icon: 'none' })
      return
    }

    try {
      setLoading(true)
      
      // 获取微信登录code
      const { code: wxCode } = await Taro.login()
      
      const res = await Network.request({
        url: '/api/users/login/wechat',
        method: 'POST',
        data: { 
          code: wxCode,
          nickname: wechatNickname,
          avatar: wechatAvatar
        }
      })

      console.log('微信登录响应:', res.data)

      if (res.data?.code === 200 && res.data?.data) {
        const user = res.data.data
        Taro.setStorageSync('userId', user.id)
        Taro.setStorageSync('userInfo', {
          nickname: user.nickname || '微信用户',
          avatar: user.avatar || '',
          openid: user.openid
        })
        Taro.setStorageSync('isLoggedIn', true)
        
        Taro.showToast({ title: '登录成功', icon: 'success' })
        setTimeout(() => {
          Taro.switchTab({ url: '/pages/profile/profile' })
        }, 1000)
      } else {
        Taro.showToast({ title: res.data?.msg || '登录失败', icon: 'none' })
      }
    } catch (error) {
      console.error('微信登录失败:', error)
      Taro.showToast({ title: '登录失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const skipLogin = () => {
    Taro.showModal({
      title: '提示',
      content: '游客模式下部分功能受限，建议登录后使用',
      confirmText: '去登录',
      cancelText: '继续逛逛',
      success: (res) => {
        if (res.confirm) {
          // 不做任何操作，留在登录页
        } else {
          Taro.switchTab({ url: '/pages/index/index' })
        }
      }
    })
  }

  return (
    <View className="min-h-screen bg-gradient-to-b from-red-50 to-gray-50 flex flex-col">
      {/* Logo区域 */}
      <View className="flex flex-col items-center pt-16 pb-8">
        <View className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-lg">
          <Text className="text-white text-3xl font-bold">购</Text>
        </View>
        <Text className="text-2xl font-bold mt-4 text-gray-800">欢迎登录</Text>
        <Text className="text-sm text-gray-500 mt-1">登录后享受更多优惠</Text>
      </View>

      {/* 登录类型切换 */}
      <View className="flex justify-center gap-4 mb-6 px-4">
        <View
          className={`px-6 py-2 rounded-full transition-all ${
            loginType === 'phone' 
              ? 'bg-red-600 shadow-lg' 
              : 'bg-white border border-gray-200'
          }`}
          onClick={() => setLoginType('phone')}
        >
          <Text className={loginType === 'phone' ? 'text-white font-medium' : 'text-gray-600'}>
            手机号登录
          </Text>
        </View>
        <View
          className={`px-6 py-2 rounded-full transition-all ${
            loginType === 'wechat' 
              ? 'bg-green-500 shadow-lg' 
              : 'bg-white border border-gray-200'
          }`}
          onClick={() => setLoginType('wechat')}
        >
          <Text className={loginType === 'wechat' ? 'text-white font-medium' : 'text-gray-600'}>
            微信登录
          </Text>
        </View>
      </View>

      {/* 手机号登录表单 */}
      {loginType === 'phone' && (
        <View className="px-4">
          <Card className="shadow-lg">
            <CardContent className="p-5">
              <View className="space-y-4">
                {/* 手机号 */}
                <View>
                  <View className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-3 border border-gray-100">
                    <Phone size={20} color="#9ca3af" />
                    <Input
                      className="bg-transparent flex-1 text-base"
                      type="number"
                      maxlength={11}
                      placeholder="请输入手机号"
                      value={phone}
                      onInput={(e) => {
                        setPhone(e.detail.value)
                        if (phoneError) validatePhone(e.detail.value)
                      }}
                      onBlur={() => validatePhone(phone)}
                    />
                  </View>
                  {phoneError && (
                    <Text className="text-xs text-red-500 mt-1 ml-1">{phoneError}</Text>
                  )}
                </View>

                {/* 验证码 */}
                <View>
                  <View className="flex gap-2">
                    <View className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-3 flex-1 border border-gray-100">
                      <MessageCircle size={20} color="#9ca3af" />
                      <Input
                        className="bg-transparent flex-1 text-base"
                        type="number"
                        maxlength={6}
                        placeholder="请输入验证码"
                        value={code}
                        onInput={(e) => {
                          setCode(e.detail.value)
                          if (codeError) validateCode(e.detail.value)
                        }}
                        onBlur={() => validateCode(code)}
                      />
                    </View>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-shrink-0"
                      onClick={sendCode}
                      disabled={countdown > 0 || loading}
                    >
                      {countdown > 0 ? `${countdown}s` : '获取验证码'}
                    </Button>
                  </View>
                  {codeError && (
                    <Text className="text-xs text-red-500 mt-1 ml-1">{codeError}</Text>
                  )}
                </View>

                {/* 登录按钮 */}
                <Button
                  className="w-full py-3 text-base"
                  onClick={handlePhoneLogin}
                  disabled={loading}
                >
                  {loading ? '登录中...' : '登录'}
                </Button>
              </View>
            </CardContent>
          </Card>
        </View>
      )}

      {/* 微信登录 */}
      {loginType === 'wechat' && (
        <View className="px-4">
          <Card className="shadow-lg">
            <CardContent className="p-5">
              {/* 微信授权区域 */}
              <View className="space-y-4 mb-4">
                {/* 头像授权 */}
                <View className="flex items-center justify-between py-2">
                  <Text className="text-sm text-gray-700">头像</Text>
                  {Taro.getEnv() === Taro.ENV_TYPE.WEAPP ? (
                    <View
                      className="flex items-center gap-2"
                      onClick={async () => {
                        try {
                          const { tempFilePaths } = await Taro.chooseImage({
                            count: 1,
                            sizeType: ['compressed'],
                            sourceType: ['album', 'camera']
                          })
                          setWechatAvatar(tempFilePaths[0])
                        } catch (error) {
                          console.error('选择头像失败:', error)
                        }
                      }}
                    >
                      {wechatAvatar ? (
                        <Image
                          src={wechatAvatar}
                          className="w-12 h-12 rounded-full"
                          mode="aspectFill"
                        />
                      ) : (
                        <View className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
                          <User size={24} color="#9ca3af" />
                        </View>
                      )}
                      <Text className="text-sm text-gray-400">点击授权</Text>
                    </View>
                  ) : (
                    <View className="flex items-center gap-2">
                      <View className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
                        <User size={24} color="#9ca3af" />
                      </View>
                      <Text className="text-sm text-gray-400">小程序可用</Text>
                    </View>
                  )}
                </View>

                {/* 昵称授权 */}
                <View className="flex items-center justify-between py-2">
                  <Text className="text-sm text-gray-700">昵称</Text>
                  {Taro.getEnv() === Taro.ENV_TYPE.WEAPP ? (
                    <View className="bg-gray-50 rounded-lg px-3 py-2 flex items-center">
                      <Input
                        type="nickname"
                        className="bg-transparent w-32 text-sm text-right"
                        placeholder="点击获取昵称"
                        value={wechatNickname}
                        onInput={onInputNickname}
                      />
                    </View>
                  ) : (
                    <View className="bg-gray-50 rounded-lg px-3 py-2">
                      <Input
                        className="bg-transparent w-32 text-sm text-right"
                        placeholder="小程序可用"
                        disabled
                      />
                    </View>
                  )}
                </View>
              </View>

              <Button
                className="w-full py-3 text-base bg-green-500 hover:bg-green-600"
                onClick={handleWechatLogin}
                disabled={loading}
              >
                {loading ? '登录中...' : '微信一键登录'}
              </Button>
              
              {Taro.getEnv() !== Taro.ENV_TYPE.WEAPP && (
                <View className="flex items-center justify-center gap-2 mt-3">
                  <Shield size={14} color="#9ca3af" />
                  <Text className="text-xs text-gray-500">
                    请在微信小程序中使用微信登录
                  </Text>
                </View>
              )}
            </CardContent>
          </Card>
        </View>
      )}

      {/* 协议勾选 */}
      <View className="px-4 mt-4">
        <View className="flex items-start gap-2">
          <Checkbox
            checked={agreed}
            onCheckedChange={() => setAgreed(!agreed)}
          />
          <View className="flex-1 pt-1">
            <Text className="text-xs text-gray-500">
              登录即表示同意
              <Text className="text-red-600">《用户协议》</Text>
              和
              <Text className="text-red-600">《隐私政策》</Text>
            </Text>
          </View>
        </View>
      </View>

      {/* 游客模式 */}
      <View className="flex-1 flex flex-col justify-end pb-8">
        <View className="text-center" onClick={skipLogin}>
          <Text className="text-sm text-gray-500">
            暂不登录，先逛逛
          </Text>
        </View>

        {/* 新用户提示 */}
        <View className="flex items-center justify-center gap-1 mt-4">
          <View className="bg-red-100 px-2 py-1 rounded">
            <Text className="text-xs text-red-600">新用户福利</Text>
          </View>
          <Text className="text-xs text-gray-600">登录即送3元无门槛优惠券</Text>
        </View>
      </View>
    </View>
  )
}
