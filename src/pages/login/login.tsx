import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { Phone, MessageCircle, User } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Network } from '@/network'

export default function Login() {
  const [loginType, setLoginType] = useState<'phone' | 'wechat'>('phone')
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [countdown, setCountdown] = useState(0)
  const [loading, setLoading] = useState(false)
  
  // 微信授权信息
  const [wechatAvatar, setWechatAvatar] = useState('')
  const [wechatNickname, setWechatNickname] = useState('')

  const sendCode = async () => {
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      Taro.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }

    if (countdown > 0) return

    try {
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
      }
    } catch (error) {
      console.error('发送验证码失败:', error)
      Taro.showToast({ title: '发送失败', icon: 'none' })
    }
  }

  const handlePhoneLogin = async () => {
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      Taro.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }

    if (!code || code.length !== 6) {
      Taro.showToast({ title: '请输入6位验证码', icon: 'none' })
      return
    }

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
      Taro.showToast({ title: '登录失败', icon: 'none' })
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
      Taro.showToast({ title: '登录失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const skipLogin = () => {
    Taro.switchTab({ url: '/pages/index/index' })
  }

  return (
    <View className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      {/* Logo */}
      <View className="mb-8">
        <View className="w-20 h-20 rounded-full bg-red-600 flex items-center justify-center">
          <Text className="text-white text-3xl font-bold">购</Text>
        </View>
      </View>

      <Text className="text-2xl font-bold mb-2">欢迎登录</Text>
      <Text className="text-sm text-gray-500 mb-8">登录后享受更多优惠</Text>

      {/* 登录类型切换 */}
      <View className="flex gap-4 mb-6">
        <View
          className={`px-4 py-2 rounded-full ${loginType === 'phone' ? 'bg-red-600' : 'bg-gray-200'}`}
          onClick={() => setLoginType('phone')}
        >
          <Text className={loginType === 'phone' ? 'text-white' : 'text-gray-600'}>
            手机号登录
          </Text>
        </View>
        <View
          className={`px-4 py-2 rounded-full ${loginType === 'wechat' ? 'bg-red-600' : 'bg-gray-200'}`}
          onClick={() => setLoginType('wechat')}
        >
          <Text className={loginType === 'wechat' ? 'text-white' : 'text-gray-600'}>
            微信登录
          </Text>
        </View>
      </View>

      {/* 手机号登录表单 */}
      {loginType === 'phone' && (
        <Card className="w-full max-w-sm">
          <CardContent className="p-4">
            <View className="space-y-3">
              {/* 手机号 */}
              <View className="flex items-center gap-2 bg-gray-50 rounded-lg px-4 py-3">
                <Phone size={20} color="#9ca3af" />
                <Input
                  className="bg-transparent flex-1"
                  type="number"
                  maxlength={11}
                  placeholder="请输入手机号"
                  value={phone}
                  onInput={(e) => setPhone(e.detail.value)}
                />
              </View>

              {/* 验证码 */}
              <View className="flex gap-2">
                <View className="flex items-center gap-2 bg-gray-50 rounded-lg px-4 py-3 flex-1">
                  <MessageCircle size={20} color="#9ca3af" />
                  <Input
                    className="bg-transparent flex-1"
                    type="number"
                    maxlength={6}
                    placeholder="请输入验证码"
                    value={code}
                    onInput={(e) => setCode(e.detail.value)}
                  />
                </View>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={sendCode}
                  disabled={countdown > 0}
                >
                  {countdown > 0 ? `${countdown}s` : '获取验证码'}
                </Button>
              </View>

              {/* 登录按钮 */}
              <Button
                className="w-full"
                onClick={handlePhoneLogin}
                disabled={loading}
              >
                {loading ? '登录中...' : '登录'}
              </Button>
            </View>
          </CardContent>
        </Card>
      )}

      {/* 微信登录 */}
      {loginType === 'wechat' && (
        <Card className="w-full max-w-sm">
          <CardContent className="p-4">
            {/* 微信授权区域 */}
            <View className="space-y-4 mb-4">
              {/* 头像授权 */}
              <View className="flex items-center justify-between">
                <Text className="text-sm">头像</Text>
                {Taro.getEnv() === Taro.ENV_TYPE.WEAPP ? (
                  <View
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
                      <View className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                        <User size={24} color="#9ca3af" />
                      </View>
                    )}
                  </View>
                ) : (
                  <View className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                    <User size={24} color="#9ca3af" />
                  </View>
                )}
              </View>

              {/* 昵称授权 */}
              <View className="flex items-center justify-between">
                <Text className="text-sm">昵称</Text>
                {Taro.getEnv() === Taro.ENV_TYPE.WEAPP ? (
                  <View className="bg-gray-50 rounded-lg px-3 py-2 w-40">
                    <Input
                      type="nickname"
                      className="bg-transparent w-full text-sm"
                      placeholder="点击获取昵称"
                      value={wechatNickname}
                      onInput={onInputNickname}
                    />
                  </View>
                ) : (
                  <View className="bg-gray-50 rounded-lg px-3 py-2 w-40">
                    <Input
                      className="bg-transparent w-full text-sm"
                      placeholder="微信小程序可用"
                      disabled
                    />
                  </View>
                )}
              </View>
            </View>

            <Button
              className="w-full bg-green-500 hover:bg-green-600"
              onClick={handleWechatLogin}
              disabled={loading}
            >
              {loading ? '登录中...' : '微信一键登录'}
            </Button>
            
            {Taro.getEnv() !== Taro.ENV_TYPE.WEAPP && (
              <Text className="block text-center text-xs text-gray-500 mt-3">
                请在微信小程序中使用微信登录
              </Text>
            )}
          </CardContent>
        </Card>
      )}

      {/* 游客模式 */}
      <View className="mt-6" onClick={skipLogin}>
        <Text className="text-sm text-gray-500">
          暂不登录，先逛逛
        </Text>
      </View>

      {/* 提示 */}
      <View className="mt-8 px-4">
        <Text className="block text-xs text-gray-400 text-center">
          登录即表示同意《用户协议》和《隐私政策》
        </Text>
        <Text className="block text-xs text-gray-400 text-center mt-2">
          新用户登录即送3元无门槛优惠券
        </Text>
      </View>
    </View>
  )
}
