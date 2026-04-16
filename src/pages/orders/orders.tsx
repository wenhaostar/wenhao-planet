import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { ClipboardList, RefreshCw, Package, ChevronRight } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { Network } from '@/network'

interface Order {
  id: string
  order_no: string
  status: string
  total_amount: string
  created_at: string
  payment_screenshots?: string[]
  order_items: Array<{
    product_name: string
    quantity: number
    price: string
  }>
}

const statusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; color: string }> = {
  pending: { label: '待支付', variant: 'secondary', color: '#f59e0b' },
  paid_confirm: { label: '待确认', variant: 'outline', color: '#8b5cf6' },
  paid: { label: '已支付', variant: 'default', color: '#3b82f6' },
  shipped: { label: '已发货', variant: 'outline', color: '#8b5cf6' },
  completed: { label: '已完成', variant: 'default', color: '#22c55e' },
  cancelled: { label: '已取消', variant: 'destructive', color: '#ef4444' }
}

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [allOrders, setAllOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [currentStatus, setCurrentStatus] = useState<string>('all')
  const [orderStats, setOrderStats] = useState({
    pending: 0,
    paid_confirm: 0,
    paid: 0,
    completed: 0,
    cancelled: 0
  })

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params
    if (params?.status) {
      setCurrentStatus(params.status)
    }
    loadOrders()
  }, [])

  // 页面显示时重新加载
  Taro.useDidShow(() => {
    loadOrders()
  })

  useEffect(() => {
    if (currentStatus === 'all') {
      setOrders(allOrders)
    } else {
      setOrders(allOrders.filter(o => o.status === currentStatus))
    }
  }, [currentStatus, allOrders])

  const loadOrders = async () => {
    try {
      setLoading(true)
      const userId = Taro.getStorageSync('userId') || 'anonymous'
      const res = await Network.request({
        url: '/api/orders',
        method: 'GET',
        data: { user_id: userId }
      })
      console.log('订单列表响应:', res.data)
      if (res.data?.data) {
        setAllOrders(res.data.data)
        // 计算订单统计
        const stats = {
          pending: res.data.data.filter((o: Order) => o.status === 'pending').length,
          paid_confirm: res.data.data.filter((o: Order) => o.status === 'paid_confirm').length,
          paid: res.data.data.filter((o: Order) => o.status === 'paid').length,
          completed: res.data.data.filter((o: Order) => o.status === 'completed').length,
          cancelled: res.data.data.filter((o: Order) => o.status === 'cancelled').length,
        }
        setOrderStats(stats)
        
        const params = Taro.getCurrentInstance().router?.params
        if (params?.status) {
          setOrders(res.data.data.filter((o: Order) => o.status === params.status))
        } else {
          setOrders(res.data.data)
        }
      }
    } catch (error) {
      console.error('加载订单失败:', error)
      Taro.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      setLoading(false)
    }
  }

  const onRefresh = async () => {
    setRefreshing(true)
    await loadOrders()
    setRefreshing(false)
    Taro.showToast({ title: '刷新成功', icon: 'success' })
  }

  const getStatusBadge = (status: string) => {
    const config = statusConfig[status] || { label: status, variant: 'outline' as const, color: '#6b7280' }
    return (
      <Badge variant={config.variant} className="px-3 py-1">
        {config.label}
      </Badge>
    )
  }

  const goToDetail = (orderId: string) => {
    Taro.navigateTo({ url: `/pages/order-detail/order-detail?id=${orderId}` })
  }

  const goToPayment = (orderId: string, e: any) => {
    e.stopPropagation()
    Taro.navigateTo({ url: `/pages/payment/payment?id=${orderId}` })
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    if (days === 0) {
      return '今天 ' + date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    } else if (days === 1) {
      return '昨天 ' + date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    } else if (days < 7) {
      return `${days}天前`
    } else {
      return date.toLocaleDateString('zh-CN')
    }
  }

  // 骨架屏
  const renderSkeleton = () => (
    <View className="min-h-screen bg-gray-50">
      <View className="bg-white px-4 py-3">
        <Skeleton className="h-10 w-full" />
      </View>
      <View className="p-4 space-y-3">
        {[1, 2, 3].map(i => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-4 w-48 mb-3" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-32 mt-3" />
            </CardContent>
          </Card>
        ))}
      </View>
    </View>
  )

  if (loading && !refreshing) {
    return renderSkeleton()
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 状态筛选 */}
      <View className="bg-white px-4 py-3 sticky top-0 z-10 border-b border-gray-100">
        <Tabs value={currentStatus} onValueChange={setCurrentStatus}>
          <TabsList>
            <TabsTrigger value="all">
              全部
              {allOrders.length > 0 && (
                <View className="ml-1 px-2 py-1 bg-gray-200 rounded-full text-xs">
                  {allOrders.length}
                </View>
              )}
            </TabsTrigger>
            <TabsTrigger value="pending">
              待支付
              {orderStats.pending > 0 && (
                <View className="ml-1 px-2 py-1 bg-red-600 text-white rounded-full text-xs">
                  {orderStats.pending}
                </View>
              )}
            </TabsTrigger>
            <TabsTrigger value="paid_confirm">
              待确认
              {orderStats.paid_confirm > 0 && (
                <View className="ml-1 px-2 py-1 bg-purple-600 text-white rounded-full text-xs">
                  {orderStats.paid_confirm}
                </View>
              )}
            </TabsTrigger>
            <TabsTrigger value="paid">
              已支付
              {orderStats.paid > 0 && (
                <View className="ml-1 px-2 py-1 bg-gray-200 rounded-full text-xs">
                  {orderStats.paid}
                </View>
              )}
            </TabsTrigger>
            <TabsTrigger value="completed">
              已完成
              {orderStats.completed > 0 && (
                <View className="ml-1 px-2 py-1 bg-gray-200 rounded-full text-xs">
                  {orderStats.completed}
                </View>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </View>

      {/* 下拉刷新提示 */}
      {refreshing && (
        <View className="flex items-center justify-center py-2 bg-gray-50">
          <RefreshCw size={16} color="#dc2626" className="animate-spin mr-2" />
          <Text className="text-sm text-gray-500">刷新中...</Text>
        </View>
      )}

      {orders.length === 0 ? (
        <View className="flex flex-col items-center justify-center py-20">
          <ClipboardList size={64} color="#d1d5db" />
          <Text className="block text-gray-500 mt-4">
            {currentStatus === 'all' ? '暂无订单' : `暂无${statusConfig[currentStatus]?.label || ''}订单`}
          </Text>
          {currentStatus !== 'all' && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => setCurrentStatus('all')}
            >
              查看全部订单
            </Button>
          )}
        </View>
      ) : (
        <>
          <View className="p-4 space-y-3">
            {orders.map((order) => (
              <Card
                key={order.id}
                className="overflow-hidden"
                onClick={() => goToDetail(order.id)}
              >
                <CardContent className="p-4">
                  {/* 订单头部 */}
                  <View className="flex items-center justify-between mb-3">
                    <View className="flex items-center gap-2">
                      <Package size={16} color="#6b7280" />
                      <Text className="text-xs text-gray-500">{order.order_no}</Text>
                    </View>
                    {getStatusBadge(order.status)}
                  </View>

                  {/* 商品列表 */}
                  <View className="space-y-2 mb-3">
                    {order.order_items?.map((item, index) => (
                      <View key={index} className="flex justify-between items-center">
                        <Text className="text-sm text-gray-700 flex-1" style={{ marginRight: '8px' }}>
                          {item.product_name}
                        </Text>
                        <View className="flex items-center gap-2">
                          <Text className="text-sm text-gray-500">x{item.quantity}</Text>
                          <Text className="text-sm font-medium">¥{item.price}</Text>
                        </View>
                      </View>
                    ))}
                  </View>

                  {/* 支付截图提示 */}
                  {order.status === 'paid_confirm' && order.payment_screenshots && order.payment_screenshots.length > 0 && (
                    <View className="flex items-center gap-2 mb-3 p-2 bg-purple-50 rounded-lg">
                      <Text className="text-xs text-purple-700">已上传支付凭证，等待商家确认</Text>
                    </View>
                  )}

                  {/* 订单底部 */}
                  <View className="flex items-center justify-between pt-3 border-t border-gray-100">
                    <Text className="text-xs text-gray-500">
                      {formatDate(order.created_at)}
                    </Text>
                    <View className="flex items-center gap-2">
                      <Text className="text-xs text-gray-500">共{order.order_items?.length || 0}件商品</Text>
                      <Text className="text-lg font-bold text-red-600">
                        ¥{order.total_amount}
                      </Text>
                    </View>
                  </View>

                  {/* 操作按钮 */}
                  {order.status === 'pending' && (
                    <View className="mt-3 flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          Taro.showModal({
                            title: '提示',
                            content: '确定要取消订单吗？',
                            success: async (res) => {
                              if (res.confirm) {
                                // TODO: 调用取消订单接口
                                Taro.showToast({ title: '订单已取消', icon: 'success' })
                                loadOrders()
                              }
                            }
                          })
                        }}
                      >
                        取消订单
                      </Button>
                      <Button
                        size="sm"
                        onClick={(e) => goToPayment(order.id, e)}
                      >
                        立即支付
                      </Button>
                    </View>
                  )}

                  {/* 查看详情 */}
                  <View className="mt-2 flex justify-end">
                    <View className="flex items-center text-xs text-gray-500">
                      <Text>查看详情</Text>
                      <ChevronRight size={14} color="#9ca3af" />
                    </View>
                  </View>
                </CardContent>
              </Card>
            ))}
          </View>
          
          {/* 下拉刷新按钮 */}
          <View className="px-4 pb-4">
            <Button
              variant="outline"
              className="w-full"
              onClick={onRefresh}
              disabled={refreshing}
            >
              <RefreshCw size={16} color="#6b7280" className="mr-2" />
              {refreshing ? '刷新中...' : '刷新订单'}
            </Button>
          </View>
        </>
      )}
    </View>
  )
}
