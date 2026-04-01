import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState } from 'react'
import { Store } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Network } from '@/network'

export default function MerchantLogin() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      Taro.showToast({ title: '请输入账号和密码', icon: 'none' })
      return
    }

    try {
      setLoading(true)
      const res = await Network.request({
        url: '/api/merchant/login',
        method: 'POST',
        data: { username, password }
      })

      console.log('商家登录响应:', res.data)

      if (res.data?.data?.token) {
        Taro.setStorageSync('merchantToken', res.data.data.token)
        Taro.setStorageSync('merchantInfo', res.data.data.merchant)
        Taro.showToast({ title: '登录成功', icon: 'success' })
        setTimeout(() => {
          Taro.redirectTo({ url: '/pages/merchant/orders/orders' })
        }, 1000)
      }
    } catch (error) {
      console.error('登录失败:', error)
      Taro.showToast({ title: '登录失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <View className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <View className="w-full max-w-sm">
        {/* Logo */}
        <View className="flex flex-col items-center mb-8">
          <View className="w-16 h-16 rounded-full bg-red-600 flex items-center justify-center mb-4">
            <Store size={32} color="#fff" />
          </View>
          <Text className="text-2xl font-bold text-gray-900">商家管理</Text>
          <Text className="text-sm text-gray-500 mt-1">请登录您的账号</Text>
        </View>

        {/* 登录表单 */}
        <Card>
          <CardContent className="p-6">
            <View className="space-y-4">
              <View>
                <Text className="block text-sm font-semibold text-gray-900 mb-2">
                  商家账号
                </Text>
                <View className="bg-gray-50 rounded-lg px-4 py-3">
                  <Input
                    className="bg-transparent w-full"
                    placeholder="请输入账号"
                    value={username}
                    onInput={(e) => setUsername(e.detail.value)}
                  />
                </View>
              </View>

              <View>
                <Text className="block text-sm font-semibold text-gray-900 mb-2">
                  密码
                </Text>
                <View className="bg-gray-50 rounded-lg px-4 py-3">
                  <Input
                    className="bg-transparent w-full"
                    password
                    placeholder="请输入密码"
                    value={password}
                    onInput={(e) => setPassword(e.detail.value)}
                  />
                </View>
              </View>

              <Button
                className="w-full mt-6"
                onClick={handleLogin}
                disabled={loading}
              >
                {loading ? '登录中...' : '登录'}
              </Button>
            </View>
          </CardContent>
        </Card>
      </View>
    </View>
  )
}
