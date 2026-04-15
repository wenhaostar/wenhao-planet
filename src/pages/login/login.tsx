import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { User, Shield, Camera, Pencil } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Network } from '@/network'

export default function Login() {
  const [loading, setLoading] = useState(false)
  const [agreed, setAgreed] = useState(false)
  
  // 用户自定义信息
  const [avatar, setAvatar] = useState('')
  const [nickname, setNickname] = useState('')
  
  // 是否已授权微信信息
  const [wechatAuthorized, setWechatAuthorized] = useState(false)

  // 获取微信昵称头像
  const getWechatInfo = async () => {
    // H5端提示
    if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP) {
      Taro.showToast({ title: '请在微信小程序中使用此功能', icon: 'none' })
      return
    }

    try {
      // 获取用户昵称
      const nicknameRes = await Taro.getUserProfile({
        desc: '用于完善用户资料'
      })
      
      if (nicknameRes.userInfo) {
        setNickname(nicknameRes.userInfo.nickName)
        // 下载并上传微信头像
        if (nicknameRes.userInfo.avatarUrl) {
          try {
            const avatarRes = await Network.downloadFile({
              url: nicknameRes.userInfo.avatarUrl
            })
            if (avatarRes.tempFilePath) {
              // 上传头像
              const uploadRes = await Network.uploadFile({
                url: '/api/upload',
                filePath: avatarRes.tempFilePath,
                name: 'file'
              })
              const data = typeof uploadRes.data === 'string' ? JSON.parse(uploadRes.data) : uploadRes.data
              if (data?.data?.url) {
                setAvatar(data.data.url)
                setWechatAuthorized(true)
                Taro.showToast({ title: '授权成功', icon: 'success' })
              }
            }
          } catch (error) {
            console.error('头像处理失败:', error)
            // 头像获取失败，昵称仍然可以使用
            setWechatAuthorized(true)
            Taro.showToast({ title: '昵称授权成功，头像请手动上传', icon: 'none' })
          }
        }
      }
    } catch (error) {
      console.error('获取微信信息失败:', error)
      Taro.showToast({ title: '授权失败，请重试', icon: 'none' })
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
        // 上传头像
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
          setWechatAuthorized(false) // 不是微信授权的
          Taro.showToast({ title: '上传成功', icon: 'success' })
        }
      }
    } catch (error) {
      console.error('选择头像失败:', error)
      Taro.showToast({ title: '选择失败', icon: 'none' })
    }
  }

  // 输入昵称
  const onInputNickname = (e: any) => {
    setNickname(e.detail.value)
    setWechatAuthorized(false) // 手动输入的
  }

  // 一键登录
  const handleLogin = async () => {
    if (!agreed) {
      Taro.showToast({ title: '请先同意用户协议', icon: 'none' })
      return
    }

    // H5端提示
    if (Taro.getEnv() !== Taro.ENV_TYPE.WEAPP) {
      Taro.showToast({ title: '请在微信小程序中登录', icon: 'none' })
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
          nickname: nickname || '微信用户',
          avatar: avatar || ''
        }
      })

      console.log('登录响应:', res.data)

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
      console.error('登录失败:', error)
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

      {/* 微信登录卡片 */}
      <View className="px-4">
        <Card className="shadow-lg">
          <CardContent className="p-5">
            {/* 头像选择 */}
            <View className="flex flex-col items-center mb-6">
              <View 
                className="relative"
                onClick={chooseLocalAvatar}
              >
                {avatar ? (
                  <Image
                    src={avatar}
                    className="w-20 h-20 rounded-full"
                    mode="aspectFill"
                  />
                ) : (
                  <View className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center">
                    <User size={40} color="#9ca3af" />
                  </View>
                )}
                {/* 摄像头图标 */}
                <View className="absolute -bottom-1 -right-1 w-7 h-7 bg-red-500 rounded-full flex items-center justify-center">
                  <Camera size={14} color="#fff" />
                </View>
              </View>
              <Text className="text-xs text-gray-400 mt-2">点击更换头像</Text>
            </View>

            {/* 昵称输入 */}
            <View className="mb-6">
              <Text className="text-sm text-gray-600 mb-2 text-center">设置昵称（选填）</Text>
              <View className="bg-gray-50 rounded-xl px-4 py-3 flex items-center">
                <Pencil size={18} color="#9ca3af" className="mr-2 flex-shrink-0" />
                <View style={{ flex: 1 }}>
                  {Taro.getEnv() === Taro.ENV_TYPE.WEAPP ? (
                    <Input
                      type="nickname"
                      className="bg-transparent w-full text-base"
                      placeholder="点击获取微信昵称或手动输入"
                      value={nickname}
                      onInput={onInputNickname}
                    />
                  ) : (
                    <Input
                      className="bg-transparent w-full text-base"
                      placeholder="输入昵称"
                      value={nickname}
                      onInput={(e) => setNickname(e.detail.value)}
                    />
                  )}
                </View>
              </View>
              {wechatAuthorized && nickname && (
                <Text className="text-xs text-green-500 text-center mt-1">
                  已授权微信昵称
                </Text>
              )}
            </View>

            {/* 微信一键登录按钮 */}
            {Taro.getEnv() === Taro.ENV_TYPE.WEAPP ? (
              <Button
                className="w-full py-3 text-base bg-green-500 hover:bg-green-600"
                onClick={handleLogin}
                disabled={loading}
              >
                {loading ? '登录中...' : '微信一键登录'}
              </Button>
            ) : (
              <View className="w-full py-3 bg-gray-200 rounded-lg text-center">
                <Text className="text-gray-500">请在微信小程序中登录</Text>
              </View>
            )}

            {/* 安全提示 */}
            <View className="flex items-center justify-center gap-2 mt-3">
              <Shield size={14} color="#9ca3af" />
              <Text className="text-xs text-gray-500">
                微信授权登录，安全可靠
              </Text>
            </View>

            {/* 获取微信信息按钮 */}
            {Taro.getEnv() === Taro.ENV_TYPE.WEAPP && (
              <View className="mt-4 pt-4 border-t border-gray-100">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={getWechatInfo}
                >
                  授权获取微信头像昵称
                </Button>
              </View>
            )}
          </CardContent>
        </Card>
      </View>

      {/* 协议勾选 */}
      <View className="px-4 mt-4">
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
