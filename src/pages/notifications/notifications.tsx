import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Bell, Package, Tag, Info, CheckCheck, Trash2 } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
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

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadNotifications()
  }, [])

  Taro.useDidShow(() => {
    loadNotifications()
  })

  const loadNotifications = async () => {
    const userId = Taro.getStorageSync('userId')
    if (!userId) {
      Taro.showToast({ title: '请先登录', icon: 'none' })
      setTimeout(() => {
        Taro.navigateTo({ url: '/pages/login/login' })
      }, 1000)
      return
    }

    try {
      setLoading(true)
      const res = await Network.request({
        url: '/api/notifications',
        method: 'GET',
        data: { user_id: userId }
      })

      if (res.data?.code === 200) {
        setNotifications(res.data.data.data || [])
      }

      // 获取未读数量
      const countRes = await Network.request({
        url: '/api/notifications/unread-count',
        method: 'GET',
        data: { user_id: userId }
      })

      if (countRes.data?.code === 200) {
        setUnreadCount(countRes.data.data.count)
      }
    } catch (error) {
      console.error('加载通知失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const markAsRead = async (notificationId: string) => {
    const userId = Taro.getStorageSync('userId')
    try {
      await Network.request({
        url: `/api/notifications/${notificationId}/read`,
        method: 'PUT',
        data: { user_id: userId }
      })
      
      // 更新本地状态
      setNotifications(notifications.map(n => 
        n.id === notificationId ? { ...n, is_read: true } : n
      ))
      setUnreadCount(Math.max(0, unreadCount - 1))
    } catch (error) {
      console.error('标记已读失败:', error)
    }
  }

  const markAllAsRead = async () => {
    const userId = Taro.getStorageSync('userId')
    try {
      await Network.request({
        url: '/api/notifications/read-all',
        method: 'POST',
        data: { user_id: userId }
      })
      
      // 更新本地状态
      setNotifications(notifications.map(n => ({ ...n, is_read: true })))
      setUnreadCount(0)
      Taro.showToast({ title: '已全部标记为已读', icon: 'success' })
    } catch (error) {
      console.error('标记全部已读失败:', error)
      Taro.showToast({ title: '操作失败', icon: 'none' })
    }
  }

  const deleteNotification = async (notificationId: string) => {
    const userId = Taro.getStorageSync('userId')
    Taro.showModal({
      title: '确认删除',
      content: '确定要删除这条通知吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await Network.request({
              url: `/api/notifications/${notificationId}`,
              method: 'DELETE',
              data: { user_id: userId }
            })
            
            // 更新本地状态
            const notification = notifications.find(n => n.id === notificationId)
            if (notification && !notification.is_read) {
              setUnreadCount(Math.max(0, unreadCount - 1))
            }
            setNotifications(notifications.filter(n => n.id !== notificationId))
            Taro.showToast({ title: '已删除', icon: 'success' })
          } catch (error) {
            console.error('删除通知失败:', error)
            Taro.showToast({ title: '删除失败', icon: 'none' })
          }
        }
      }
    })
  }

  const handleNotificationClick = (notification: Notification) => {
    // 标记为已读
    if (!notification.is_read) {
      markAsRead(notification.id)
    }

    // 跳转到相关页面
    if (notification.type === 'order' && notification.related_id) {
      Taro.navigateTo({ url: `/pages/order-detail/order-detail?id=${notification.related_id}` })
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'order':
        return <Package size={24} color="#dc2626" />
      case 'promotion':
        return <Tag size={24} color="#22c55e" />
      default:
        return <Info size={24} color="#6b7280" />
    }
  }

  const formatTime = (dateString: string) => {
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
    return date.toLocaleDateString()
  }

  if (loading) {
    return (
      <View className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Text className="text-gray-500">加载中...</Text>
      </View>
    )
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 顶部操作栏 */}
      {notifications.length > 0 && unreadCount > 0 && (
        <View className="bg-white px-4 py-3 flex items-center justify-between border-b border-gray-100">
          <Text className="text-sm text-gray-600">
            {unreadCount} 条未读消息
          </Text>
          <Button size="sm" variant="outline" onClick={markAllAsRead}>
            <CheckCheck size={16} color="#6b7280" className="mr-1" />
            全部已读
          </Button>
        </View>
      )}

      {/* 通知列表 */}
      {notifications.length === 0 ? (
        <View className="flex flex-col items-center justify-center py-20">
          <Bell size={64} color="#d1d5db" />
          <Text className="block text-gray-500 mt-4">暂无通知</Text>
        </View>
      ) : (
        <View className="p-4">
          {notifications.map((notification) => (
            <Card
              key={notification.id}
              className={`mb-3 ${!notification.is_read ? 'border-l-4 border-l-red-600' : ''}`}
            >
              <CardContent className="p-4">
                <View
                  className="flex items-start gap-3"
                  onClick={() => handleNotificationClick(notification)}
                >
                  {/* 图标 */}
                  <View className="flex-shrink-0">
                    {getNotificationIcon(notification.type)}
                  </View>

                  {/* 内容 */}
                  <View className="flex-1 min-w-0">
                    <View className="flex items-center gap-2 mb-1">
                      <Text className="font-semibold">{notification.title}</Text>
                      {!notification.is_read && (
                        <Badge variant="default" className="text-xs">新</Badge>
                      )}
                    </View>
                    <Text className="block text-sm text-gray-600 mb-2">
                      {notification.content}
                    </Text>
                    <Text className="block text-xs text-gray-400">
                      {formatTime(notification.created_at)}
                    </Text>
                  </View>

                  {/* 删除按钮 */}
                  <View
                    className="flex-shrink-0"
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteNotification(notification.id)
                    }}
                  >
                    <Trash2 size={20} color="#9ca3af" />
                  </View>
                </View>
              </CardContent>
            </Card>
          ))}
        </View>
      )}
    </View>
  )
}
