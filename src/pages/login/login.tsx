import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { User, Shield, Camera } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Network } from '@/network'

type LoginMode = 'quick' | 'phone' | 'custom'

export default function Login() {
  const [loading, setLoading] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [loginMode, setLoginMode] = useState<LoginMode>('quick')
  
  // 手机验证码登录状态
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [countdown, setCountdown] = useState(0)
  const [phoneError, setPhoneError] = useState('')
  const [codeError, setCodeError] = useState('')
  
  // 自定义登录状态
  const [avatar, setAvatar] = useState('')
  const [nickname, setNickname] = useState('')
  const [nicknameError, setNicknameError] = useState('')

  // 倒计时效果
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [countdown])

  // 验证手机号
  const validatePhone = (value: string) => {
    if (!value.trim()) {
      setPhoneError('请输入手机号')
      return false
    }
    if (!/^1[3-9]\d{9}$/.test(value)) {
      setPhoneError('手机号格式不正确')
      return false
    }
    setPhoneError('')
    return true
  }

  // 验证验证码
  const validateCode = (value: string) => {
    if (!value.trim()) {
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

  // 发送验证码
  const handleSendCode = async () => {
    if (!agreed) {
      Taro.showToast({ title: '请先同意用户协议', icon: 'none' })
      return
    }
    
    if (!validatePhone(phone)) return

    try {
      setLoading(true)
      const res = await Network.request({
        url: '/api/users/send-code',
        method: 'POST',
        data: { phone }
      })

      console.log('发送验证码响应:', res.data)

      if (res.data?.code === 200 && res.data?.data?.success) {
        Taro.showToast({ title: '验证码已发送', icon: 'success' })
        setCountdown(60) // 开始60秒倒计时
      } else {
        Taro.showToast({ title: res.data?.data?.message || '发送失败', icon: 'none' })
      }
    } catch (error) {
      console.error('发送验证码失败:', error)
      Taro.showToast({ title: '发送失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  // 手机验证码登录
  const handlePhoneLogin = async () => {
    if (!agreed) {
      Taro.showToast({ title: '请先同意用户协议', icon: 'none' })
      return
    }
    
    if (!validatePhone(phone)) return
    if (!validateCode(code)) return

    try {
      setLoading(true)
      const res = await Network.request({
        url: '/api/users/login/phone',
        method: 'POST',
        data: { phone, code }
      })

      console.log('手机登录响应:', res.data)

      if (res.data?.code === 200 && res.data?.data) {
        const user = res.data.data
        Taro.setStorageSync('userId', user.id)
        Taro.setStorageSync('userInfo', {
          nickname: user.nickname || '用户',
          avatar: user.avatar || '',
          phone: user.phone || phone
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

  // 选择本地头像
  const chooseLocalAvatar = async () => {
    try {
      const { tempFilePaths } = await Taro.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera']
      })
      
      if (tempFilePaths[0]) {
        Taro.showLoading({ title: '上传中...' })
        const uploadRes = await Network.uploadFile({
          url: '/api/upload',
          filePath: tempFilePaths[0],
          name: 'file'
        })
        Taro.hideLoading()
        
        const data = typeof uploadRes.data === 'string' ? JSON.parse(uploadRes.data) : uploadRes.data
        if (data?.data?.url) {
          setAvatar(data.data.url)
          Taro.showToast({ title: '上传成功', icon: 'success' })
        }
      }
    } catch (error) {
      console.error('选择头像失败:', error)
      Taro.showToast({ title: '选择失败', icon: 'none' })
    }
  }

  // 验证昵称
  const validateNickname = (value: string) => {
    if (!value.trim()) {
      setNicknameError('请输入昵称')
      return false
    }
    if (value.trim().length < 2) {
      setNicknameError('昵称至少2个字符')
      return false
    }
    if (value.trim().length > 20) {
      setNicknameError('昵称最多20个字符')
      return false
    }
    setNicknameError('')
    return true
  }

  // 自定义登录（昵称+头像）
  const handleCustomLogin = async () => {
    if (!agreed) {
      Taro.showToast({ title: '请先同意用户协议', icon: 'none' })
      return
    }

    if (!validateNickname(nickname)) return

    try {
      setLoading(true)
      
      const res = await Network.request({
        url: '/api/users/login/custom',
        method: 'POST',
        data: { 
          nickname: nickname.trim(),
          avatar: avatar || ''
        }
      })

      console.log('自定义登录响应:', res.data)

      if (res.data?.code === 200 && res.data?.data) {
        const user = res.data.data
        Taro.setStorageSync('userId', user.id)
        Taro.setStorageSync('userInfo', {
          nickname: user.nickname || nickname.trim(),
          avatar: user.avatar || avatar,
          phone: user.phone || ''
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

  // 一键登录（自动生成昵称）
  const handleQuickLogin = async () => {
    if (!agreed) {
      Taro.showToast({ title: '请先同意用户协议', icon: 'none' })
      return
    }

    try {
      setLoading(true)
      
      const randomNickname = `用户${Math.random().toString(36).slice(2, 8)}`
      
      const res = await Network.request({
        url: '/api/users/login/custom',
        method: 'POST',
        data: { 
          nickname: randomNickname,
          avatar: ''
        }
      })

      console.log('一键登录响应:', res.data)

      if (res.data?.code === 200 && res.data?.data) {
        const user = res.data.data
        Taro.setStorageSync('userId', user.id)
        Taro.setStorageSync('userInfo', {
          nickname: user.nickname || randomNickname,
          avatar: user.avatar || '',
          phone: user.phone || ''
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
      console.error('一键登录失败:', error)
      Taro.showToast({ title: '登录失败，请重试', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  // 游客跳过登录
  const handleSkipLogin = () => {
    Taro.showModal({
      title: '提示',
      content: '游客模式下部分功能受限，建议登录后使用',
      confirmText: '去登录',
      cancelText: '继续逛逛',
      success: (res) => {
        if (!res.confirm) {
          Taro.switchTab({ url: '/pages/index/index' })
        }
      }
    })
  }

  return (
    <View className="min-h-screen bg-gradient-to-b from-red-50 to-gray-50 flex flex-col">
      {/* Logo区域 */}
      <View className="flex flex-col items-center pt-12 pb-6">
        <View className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center shadow-lg">
          <Text className="text-white text-3xl font-bold">购</Text>
        </View>
        <Text className="text-2xl font-bold mt-4 text-gray-800">欢迎登录</Text>
        <Text className="text-sm text-gray-500 mt-1">登录后享受更多优惠</Text>
      </View>

      {/* 登录卡片 */}
      <View className="px-4 flex-1">
        <Card className="shadow-lg">
          <CardContent className="p-5">
            {/* 登录方式切换 */}
            <View className="flex bg-gray-100 rounded-xl p-1 mb-5">
              <View
                className={`flex-1 py-2 rounded-lg text-center transition-all ${
                  loginMode === 'quick' ? 'bg-white shadow-sm' : ''
                }`}
                onClick={() => setLoginMode('quick')}
              >
                <Text className={`text-sm font-medium ${loginMode === 'quick' ? 'text-red-600' : 'text-gray-500'}`}>
                  一键登录
                </Text>
              </View>
              <View
                className={`flex-1 py-2 rounded-lg text-center transition-all ${
                  loginMode === 'phone' ? 'bg-white shadow-sm' : ''
                }`}
                onClick={() => setLoginMode('phone')}
              >
                <Text className={`text-sm font-medium ${loginMode === 'phone' ? 'text-red-600' : 'text-gray-500'}`}>
                  手机验证码
                </Text>
              </View>
              <View
                className={`flex-1 py-2 rounded-lg text-center transition-all ${
                  loginMode === 'custom' ? 'bg-white shadow-sm' : ''
                }`}
                onClick={() => setLoginMode('custom')}
              >
                <Text className={`text-sm font-medium ${loginMode === 'custom' ? 'text-red-600' : 'text-gray-500'}`}>
                  自定义
                </Text>
              </View>
            </View>

            {/* 一键登录 */}
            {loginMode === 'quick' && (
              <View className="mb-4">
                <Button
                  className="w-full bg-green-500 hover:bg-green-600"
                  onClick={handleQuickLogin}
                  disabled={loading}
                >
                  <Text className="text-white font-medium">
                    {loading ? '登录中...' : '一键登录（自动生成昵称）'}
                  </Text>
                </Button>
                <Text className="block text-xs text-gray-400 text-center mt-3">
                  无需设置，一键即可登录
                </Text>
              </View>
            )}

            {/* 手机验证码登录 */}
            {loginMode === 'phone' && (
              <View className="mb-4">
                {/* 手机号输入 */}
                <View className="bg-gray-50 rounded-xl px-4 py-3 mb-3">
                  <Input
                    className="w-full"
                    placeholder="请输入手机号"
                    type="number"
                    maxlength={11}
                    value={phone}
                    onInput={(e) => {
                      setPhone(e.detail.value)
                      if (phoneError) validatePhone(e.detail.value)
                    }}
                    onBlur={() => validatePhone(phone)}
                  />
                </View>
                {phoneError && (
                  <Text className="text-xs text-red-500 mb-2">{phoneError}</Text>
                )}

                {/* 验证码输入 */}
                <View className="flex gap-2 mb-3">
                  <View className="flex-1 bg-gray-50 rounded-xl px-4 py-3">
                    <Input
                      className="w-full"
                      placeholder="请输入验证码"
                      type="number"
                      maxlength={6}
                      value={code}
                      onInput={(e) => {
                        setCode(e.detail.value)
                        if (codeError) validateCode(e.detail.value)
                      }}
                      onBlur={() => validateCode(code)}
                    />
                  </View>
                  <Button
                    className={`${countdown > 0 ? 'bg-gray-200 text-gray-500' : 'bg-red-500 text-white'}`}
                    onClick={handleSendCode}
                    disabled={countdown > 0 || loading}
                  >
                    <Text className="text-sm font-medium">
                      {countdown > 0 ? `${countdown}s` : '获取验证码'}
                    </Text>
                  </Button>
                </View>
                {codeError && (
                  <Text className="text-xs text-red-500 mb-2">{codeError}</Text>
                )}

                <Button
                  className="w-full"
                  onClick={handlePhoneLogin}
                  disabled={loading}
                >
                  <Text className="text-white font-medium">
                    {loading ? '登录中...' : '登录'}
                  </Text>
                </Button>
              </View>
            )}

            {/* 自定义登录 */}
            {loginMode === 'custom' && (
              <View className="mb-4">
                {/* 头像选择 */}
                <View className="flex flex-col items-center mb-4">
                  <View className="relative" onClick={chooseLocalAvatar}>
                    {avatar ? (
                      <Image src={avatar} className="w-16 h-16 rounded-full" mode="aspectFill" />
                    ) : (
                      <View className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center">
                        <User size={32} color="#9ca3af" />
                      </View>
                    )}
                    <View className="absolute -bottom-1 -right-1 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center">
                      <Camera size={12} color="#fff" />
                    </View>
                  </View>
                  <Text className="text-xs text-gray-400 mt-2">点击设置头像（选填）</Text>
                </View>
                
                {/* 昵称输入 */}
                <View className="bg-gray-50 rounded-xl px-4 py-3 mb-2">
                  <Input
                    className="w-full text-center"
                    placeholder="请输入昵称（2-20字符）"
                    value={nickname}
                    maxlength={20}
                    onInput={(e) => {
                      setNickname(e.detail.value)
                      if (nicknameError) validateNickname(e.detail.value)
                    }}
                    onBlur={() => validateNickname(nickname)}
                  />
                </View>
                {nicknameError && (
                  <Text className="text-xs text-red-500 text-center mb-2">{nicknameError}</Text>
                )}
                
                <Button
                  className="w-full"
                  onClick={handleCustomLogin}
                  disabled={loading}
                >
                  <Text className="text-white font-medium">
                    {loading ? '登录中...' : '确认登录'}
                  </Text>
                </Button>
              </View>
            )}

            {/* 安全提示 */}
            <View className="flex items-center justify-center gap-2 mt-2">
              <Shield size={14} color="#9ca3af" />
              <Text className="text-xs text-gray-500">信息安全有保障</Text>
            </View>
          </CardContent>
        </Card>

        {/* 协议勾选 */}
        <View className="mt-4">
          <View className="flex items-start gap-2">
            <View 
              className={`w-5 h-5 rounded flex items-center justify-center mt-1 ${
                agreed ? 'bg-red-500' : 'bg-gray-200'
              }`}
              onClick={() => setAgreed(!agreed)}
            >
              {agreed && <Text className="text-white text-xs">✓</Text>}
            </View>
            <View className="flex-1 pt-1">
              <Text className="text-xs text-gray-500">登录即表示同意</Text>
              <Text
                className="text-xs text-red-600"
                onClick={() => Taro.navigateTo({ url: '/pages/agreement/index' })}
              >
                《用户协议》
              </Text>
              <Text className="text-xs text-gray-500">和</Text>
              <Text
                className="text-xs text-red-600"
                onClick={() => Taro.navigateTo({ url: '/pages/privacy/index' })}
              >
                《隐私政策》
              </Text>
            </View>
          </View>
        </View>

        {/* 游客模式 */}
        <View className="mt-6 pb-8">
          <View className="text-center" onClick={handleSkipLogin}>
            <Text className="text-sm text-gray-500">暂不登录，先逛逛</Text>
          </View>
          <View className="flex items-center justify-center gap-1 mt-3">
            <View className="bg-red-100 px-2 py-1 rounded">
              <Text className="text-xs text-red-600">新用户福利</Text>
            </View>
            <Text className="text-xs text-gray-600">登录即送3元无门槛优惠券</Text>
          </View>
        </View>
      </View>
    </View>
  )
}
