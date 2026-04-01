import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { ChevronRight, Camera, Store, Phone, Info } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogFooter } from '@/components/ui/dialog'
import { Network } from '@/network'

interface UserInfo {
  nickname: string
  avatar: string
  phone?: string
}

export default function Settings() {
  const [userInfo, setUserInfo] = useState<UserInfo>({
    nickname: '',
    avatar: ''
  })
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editForm, setEditForm] = useState({
    nickname: '',
    avatar: ''
  })
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    loadUserInfo()
  }, [])

  const loadUserInfo = () => {
    const loggedIn = Taro.getStorageSync('isLoggedIn')
    setIsLoggedIn(loggedIn)

    const savedUserInfo = Taro.getStorageSync('userInfo')
    if (savedUserInfo) {
      setUserInfo(savedUserInfo)
      setEditForm({
        nickname: savedUserInfo.nickname,
        avatar: savedUserInfo.avatar || ''
      })
    }
  }

  const openEditDialog = () => {
    setEditForm({
      nickname: userInfo.nickname,
      avatar: userInfo.avatar || ''
    })
    setEditDialogOpen(true)
  }

  const chooseAvatar = async () => {
    try {
      const result = await Taro.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera']
      })

      const tempFilePath = result.tempFilePaths[0]
      setUploading(true)

      const uploadRes = await Network.uploadFile({
        url: '/api/upload/image',
        filePath: tempFilePath,
        name: 'file'
      })

      const data = typeof uploadRes.data === 'string' ? JSON.parse(uploadRes.data) : uploadRes.data
      if (data.code === 200 && data.data?.url) {
        setEditForm({ ...editForm, avatar: data.data.url })
        Taro.showToast({ title: '上传成功', icon: 'success' })
      }
    } catch (error) {
      console.error('上传头像失败:', error)
      Taro.showToast({ title: '上传失败', icon: 'none' })
    } finally {
      setUploading(false)
    }
  }

  const saveUserInfo = async () => {
    if (!editForm.nickname.trim()) {
      Taro.showToast({ title: '请输入昵称', icon: 'none' })
      return
    }

    const newUserInfo = {
      ...userInfo,
      nickname: editForm.nickname.trim(),
      avatar: editForm.avatar
    }

    // 更新本地存储
    Taro.setStorageSync('userInfo', newUserInfo)
    setUserInfo(newUserInfo)

    // 如果已登录，同步到服务器
    const userId = Taro.getStorageSync('userId')
    if (userId && isLoggedIn) {
      try {
        await Network.request({
          url: `/api/users/${userId}`,
          method: 'PUT',
          data: {
            nickname: editForm.nickname.trim(),
            avatar: editForm.avatar
          }
        })
      } catch (error) {
        console.error('更新用户信息失败:', error)
      }
    }

    setEditDialogOpen(false)
    Taro.showToast({ title: '保存成功', icon: 'success' })
  }

  const goToAddress = () => {
    Taro.navigateTo({ url: '/pages/address/address' })
  }

  const goToMerchantLogin = () => {
    Taro.navigateTo({ url: '/pages/merchant/login/login' })
  }

  const contactUs = () => {
    Taro.makePhoneCall({
      phoneNumber: '16692936393'
    })
  }

  const handleLogout = () => {
    Taro.showModal({
      title: '提示',
      content: '是否退出登录？',
      success: (res) => {
        if (res.confirm) {
          Taro.removeStorageSync('isLoggedIn')
          Taro.removeStorageSync('userId')
          Taro.removeStorageSync('userInfo')
          Taro.showToast({ title: '已退出', icon: 'success' })
          setTimeout(() => {
            Taro.switchTab({ url: '/pages/index/index' })
          }, 1000)
        }
      }
    })
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 用户信息卡片 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-4">
          <View className="flex items-center gap-4">
            <View className="relative">
              {userInfo.avatar ? (
                <Image
                  src={userInfo.avatar}
                  className="w-16 h-16 rounded-full"
                  mode="aspectFill"
                />
              ) : (
                <View className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center">
                  <Text className="text-2xl text-gray-400">
                    {userInfo.nickname?.charAt(0) || '用'}
                  </Text>
                </View>
              )}
            </View>
            <View className="flex-1">
              <Text className="text-lg font-semibold">{userInfo.nickname || '未设置昵称'}</Text>
              <Text className="text-sm text-gray-500 mt-1">
                {isLoggedIn ? (userInfo.phone || '已登录') : '游客模式'}
              </Text>
            </View>
            <Button variant="outline" size="sm" onClick={openEditDialog}>
              编辑
            </Button>
          </View>
        </CardContent>
      </Card>

      {/* 设置项 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-0">
          <View
            className="flex items-center justify-between p-4 border-b border-gray-100"
            onClick={openEditDialog}
          >
            <View className="flex items-center gap-3">
              <Camera size={20} color="#dc2626" />
              <Text>头像设置</Text>
            </View>
            <ChevronRight size={20} color="#9ca3af" />
          </View>

          <View
            className="flex items-center justify-between p-4 border-b border-gray-100"
            onClick={openEditDialog}
          >
            <View className="flex items-center gap-3">
              <Info size={20} color="#dc2626" />
              <Text>昵称设置</Text>
            </View>
            <ChevronRight size={20} color="#9ca3af" />
          </View>

          <View
            className="flex items-center justify-between p-4 border-b border-gray-100"
            onClick={goToAddress}
          >
            <View className="flex items-center gap-3">
              <View className="w-5 h-5 rounded-full bg-red-600 flex items-center justify-center">
                <Text className="text-white text-xs">址</Text>
              </View>
              <Text>地址设置</Text>
            </View>
            <ChevronRight size={20} color="#9ca3af" />
          </View>

          <View
            className="flex items-center justify-between p-4"
            onClick={contactUs}
          >
            <View className="flex items-center gap-3">
              <Phone size={20} color="#dc2626" />
              <Text>联系我们</Text>
            </View>
            <View className="flex items-center gap-2">
              <Text className="text-sm text-gray-500">16692936393</Text>
              <ChevronRight size={20} color="#9ca3af" />
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 商家后台 */}
      <Card className="mx-4 mt-4">
        <CardContent className="p-0">
          <View
            className="flex items-center justify-between p-4"
            onClick={goToMerchantLogin}
          >
            <View className="flex items-center gap-3">
              <Store size={20} color="#dc2626" />
              <Text>商家后台</Text>
            </View>
            <ChevronRight size={20} color="#9ca3af" />
          </View>
        </CardContent>
      </Card>

      {/* 退出登录 */}
      {isLoggedIn && (
        <View className="px-4 mt-6">
          <Button
            variant="outline"
            className="w-full"
            onClick={handleLogout}
          >
            退出登录
          </Button>
        </View>
      )}

      {/* 登录提示 */}
      {!isLoggedIn && (
        <View className="px-4 mt-6">
          <Button
            className="w-full"
            onClick={() => Taro.navigateTo({ url: '/pages/login/login' })}
          >
            立即登录，领取3元优惠券
          </Button>
        </View>
      )}

      {/* 编辑个人信息弹窗 */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <Text className="text-lg font-bold">编辑个人信息</Text>
          </DialogHeader>

          <View className="space-y-4 py-4">
            {/* 头像 */}
            <View className="flex flex-col items-center">
              <View 
                className="relative"
                onClick={chooseAvatar}
              >
                {editForm.avatar ? (
                  <Image
                    src={editForm.avatar}
                    className="w-20 h-20 rounded-full"
                    mode="aspectFill"
                  />
                ) : (
                  <View className="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center">
                    <Text className="text-3xl text-gray-400">
                      {editForm.nickname?.charAt(0) || '用'}
                    </Text>
                  </View>
                )}
                <View className="absolute bottom-0 right-0 bg-red-600 rounded-full p-1">
                  <Camera size={16} color="#fff" />
                </View>
              </View>
              <Text className="text-sm text-gray-500 mt-2">
                {uploading ? '上传中...' : '点击更换头像'}
              </Text>
            </View>

            {/* 昵称 */}
            <View>
              <Text className="block text-sm font-semibold mb-2">昵称</Text>
              <View className="bg-gray-50 rounded-lg px-4 py-3">
                <Input
                  className="bg-transparent w-full"
                  placeholder="请输入昵称"
                  value={editForm.nickname}
                  onInput={(e) => setEditForm({ ...editForm, nickname: e.detail.value })}
                />
              </View>
            </View>
          </View>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              取消
            </Button>
            <Button onClick={saveUserInfo}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </View>
  )
}
