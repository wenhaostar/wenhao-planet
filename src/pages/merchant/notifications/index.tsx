import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Bell, ClipboardList, CheckCheck, Trash2 } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Network } from '@/network'

interface Notification {
  id: string
  title: string
  content: string
  type: string
  is_read: boolean
  related_id: string
  created_at: string
}

const typeConfig: Record<string, { label: string; icon: any; color: string }> = {
  order: { label: '订单', icon: ClipboardList, color: '#3b82f6' },
  system: { label: '系统', icon: Bell, color: '#8b5cf6' },
}

export default function MerchantNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkAuth()
    loadNotifications()
  }, [])

  const checkAuth = () => {
    const token = Taro.getStorageSync('merchantToken')
    if (!token) {
      Taro.redirectTo({ url: '/pages/merchant/login/login' })
    }
  }

  const loadNotifications = async () => {
    const merchant = Taro.getStorageSync('merchantInfo')
    if (!merchant) return

    try {
      setLoading(true)
      const res = await Network.request({
        url: '/api/merchant/notifications',
        method: 'GET',
        data: { merchantId: merchant.id }
      })

      if (res.data?.code === 200) {
        setNotifications(res.data.data.data || [])
      }
    } catch (error) {
      console.error('加载通知失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const markAsRead = async (notificationId: string) => {
    const merchant = Taro.getStorageSync('merchantInfo')
    if (!merchant) return

    try {
      await Network.request({
        url: `/api/merchant/notifications/${notificationId}/read`,
        method: 'PUT',
        data: { merchantId: merchant.id }
      })
      // 刷新列表
      loadNotifications()
    } catch (error) {
      console.error('标记已读失败:', error)
    }
  }

  const markAllAsRead = async () => {
    const merchant = Taro.getStorageSync('merchantInfo')
    if (!merchant) return

    try {
      await Network.request({
        url: '/api/merchant/notifications/read-all',
        method: 'POST',
        data: { merchantId: merchant.id }
      })
      Taro.showToast({ title: '已全部标记为已读', icon: 'success' })
      loadNotifications()
    } catch (error) {
      console.error('标记全部已读失败:', error)
    }
  }

  const deleteNotification = async (notificationId: string) => {
    const merchant = Taro.getStorageSync('merchantInfo')
    if (!merchant) return

    try {
      await Network.request({
        url: `/api/merchant/notifications/${notificationId}`,
        method: 'DELETE',
        data: { merchantId: merchant.id }
      })
      Taro.showToast({ title: '已删除', icon: 'success' })
      loadNotifications()
    } catch (error) {
      console.error('删除通知失败:', error)
    }
  }

  const handleNotificationClick = (notification: Notification) => {
    // 标记为已读
    if (!notification.is_read) {
      markAsRead(notification.id)
    }

    // 根据类型跳转
    if (notification.type === 'order' && notification.related_id) {
      Taro.navigateTo({ url: `/pages/merchant/orders/orders?id=${notification.related_id}` })
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / (1000 * 60))
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))

    if (minutes < 1) return '刚刚'
    if (minutes < 60) return `${minutes}分钟前`
    if (hours < 24) return `${hours}小时前`
    if (days < 7) return `${days}天前`
    return date.toLocaleDateString('zh-CN')
  }

  const getTypeConfig = (type: string) => {
    return typeConfig[type] || typeConfig.system
  }

  if (loading) {
    return (
      <View className="min-h-screen bg-gray-50 p-4">
        {[1, 2, 3].map(i => (
          <Card key={i} className="mb-3">
            <CardContent className="p-4">
              <Skeleton className="h-4 w-48 mb-2" />
              <Skeleton className="h-3 w-full mb-2" />
              <Skeleton className="h-3 w-24" />
            </CardContent>
          </Card>
        ))}
      </View>
    )
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 头部 */}
      <View className="bg-white px-4 py-3 sticky top-0 z-10 border-b border-gray-100 flex items-center justify-between">
        <View className="flex items-center gap-2">
          <Bell size={20} color="#dc2626" />
          <Text className="font-semibold">消息通知</Text>
        </View>
        {notifications.some(n => !n.is_read) && (
          <View onClick={markAllAsRead}>
            <Text className="text-sm text-red-600">全部已读</Text>
          </View>
        )}
      </View>

      {/* 通知列表 */}
      {notifications.length === 0 ? (
        <View className="flex flex-col items-center justify-center py-20">
          <Bell size={64} color="#d1d5db" />
          <Text className="block text-gray-500 mt-4">暂无通知</Text>
        </View>
      ) : (
        <View className="p-4 space-y-3">
          {notifications.map((notification) => {
            const config = getTypeConfig(notification.type)
            return (
              <Card
                key={notification.id}
                className={`${!notification.is_read ? 'border-l-4 border-l-red-600' : ''}`}
              >
                <CardContent className="p-4">
                  <View
                    className="flex items-start gap-3"
                    onClick={() => handleNotificationClick(notification)}
                  >
                    <View
                      className="w-10 h-10 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: `${config.color}20` }}
                    >
                      <config.icon size={20} color={config.color} />
                    </View>
                    <View className="flex-1">
                      <View className="flex items-center justify-between mb-1">
                        <Text className="font-semibold text-sm">{notification.title}</Text>
                        <Text className="text-xs text-gray-400">
                          {formatDate(notification.created_at)}
                        </Text>
                      </View>
                      <Text className="text-sm text-gray-600 mt-1">{notification.content}</Text>
                      <View className="flex items-center gap-2 mt-2">
                        <View className="px-2 py-1 bg-gray-100 rounded text-xs text-gray-500">
                          {config.label}
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* 操作按钮 */}
                  <View className="flex justify-end gap-2 mt-3 pt-3 border-t border-gray-100">
                    {!notification.is_read && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          markAsRead(notification.id)
                        }}
                      >
                        <CheckCheck size={14} color="#3b82f6" />
                        <Text className="ml-1">标记已读</Text>
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        Taro.showModal({
                          title: '确认删除',
                          content: '确定要删除这条通知吗？',
                          success: (res) => {
                            if (res.confirm) {
                              deleteNotification(notification.id)
                            }
                          }
                        })
                      }}
                    >
                      <Trash2 size={14} color="#ef4444" />
                    </Button>
                  </View>
                </CardContent>
              </Card>
            )
          })}
        </View>
      )}
    </View>
  )
}
