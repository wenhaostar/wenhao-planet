import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { ClipboardList, RefreshCw, Package, ChevronRight, Search, X, Clock } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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

const statusTabs = [
  { value: 'all', label: '全部' },
  { value: 'pending', label: '待支付' },
  { value: 'paid_confirm', label: '待确认' },
  { value: 'paid', label: '已支付' },
  { value: 'completed', label: '已完成' }
]

const dateFilterOptions = [
  { value: 'all', label: '全部' },
  { value: 'today', label: '今天' },
  { value: 'week', label: '本周' },
  { value: 'month', label: '本月' }
]

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [allOrders, setAllOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [currentStatus, setCurrentStatus] = useState<string>('all')
  const [dateFilter, setDateFilter] = useState<string>('all')
  const [searchKeyword, setSearchKeyword] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [orderStats, setOrderStats] = useState({
    total: 0,
    pending: 0,
    paid_confirm: 0,
    paid: 0,
    completed: 0,
    totalAmount: 0
  })

  useEffect(() => {
    const params = Taro.getCurrentInstance().router?.params
    if (params?.status) {
      setCurrentStatus(params.status)
    }
    loadOrders()
  }, [])

  Taro.useDidShow(() => {
    loadOrders()
  })

  useEffect(() => {
    filterOrders()
  }, [currentStatus, dateFilter, searchKeyword, allOrders])

  const filterOrders = () => {
    let filtered = [...allOrders]

    // 状态筛选
    if (currentStatus !== 'all') {
      filtered = filtered.filter(o => o.status === currentStatus)
    }

    // 日期筛选
    if (dateFilter !== 'all') {
      const now = new Date()
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      
      filtered = filtered.filter(order => {
        const orderDate = new Date(order.created_at)
        switch (dateFilter) {
          case 'today':
            return orderDate >= today
          case 'week':
            const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
            return orderDate >= weekAgo
          case 'month':
            const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000)
            return orderDate >= monthAgo
          default:
            return true
        }
      })
    }

    // 搜索筛选
    if (searchKeyword) {
      filtered = filtered.filter(order => 
        order.order_no.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        order.order_items?.some(item => 
          item.product_name.toLowerCase().includes(searchKeyword.toLowerCase())
        )
      )
    }

    setOrders(filtered)
  }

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
        const data = res.data.data
        const stats = {
          total: data.length,
          pending: data.filter((o: Order) => o.status === 'pending').length,
          paid_confirm: data.filter((o: Order) => o.status === 'paid_confirm').length,
          paid: data.filter((o: Order) => ['paid', 'shipped'].includes(o.status)).length,
          completed: data.filter((o: Order) => o.status === 'completed').length,
          totalAmount: data.reduce((sum: number, o: Order) => sum + parseFloat(o.total_amount), 0)
        }
        setOrderStats(stats)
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

  const cancelOrder = async (orderId: string, e: any) => {
    e.stopPropagation()
    Taro.showModal({
      title: '提示',
      content: '确定要取消订单吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await Network.request({
              url: `/api/orders/${orderId}/cancel`,
              method: 'PUT'
            })
            Taro.showToast({ title: '订单已取消', icon: 'success' })
            loadOrders()
          } catch (error) {
            Taro.showToast({ title: '取消失败', icon: 'none' })
          }
        }
      }
    })
  }

  const confirmReceive = async (orderId: string, e: any) => {
    e.stopPropagation()
    Taro.showModal({
      title: '确认收货',
      content: '确认已收到商品？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await Network.request({
              url: `/api/orders/${orderId}/complete`,
              method: 'PUT'
            })
            Taro.showToast({ title: '已确认收货', icon: 'success' })
            loadOrders()
          } catch (error) {
            Taro.showToast({ title: '操作失败', icon: 'none' })
          }
        }
      }
    })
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
    <View className="min-h-screen bg-gray-50 pb-4">
      {/* 顶部标题栏 */}
      <View className="bg-gradient-to-r from-red-600 to-red-500 px-4 py-4 sticky top-0 z-10">
        <View className="flex items-center justify-between">
          <Text className="text-lg font-bold text-white">我的订单</Text>
          <View className="flex items-center gap-3">
            <View onClick={() => setShowSearch(!showSearch)}>
              <Search size={20} color="#fff" />
            </View>
            <View onClick={onRefresh}>
              <RefreshCw size={20} color="#fff" className={refreshing ? 'animate-spin' : ''} />
            </View>
          </View>
        </View>
      </View>

      {/* 搜索栏 */}
      {showSearch && (
        <View className="bg-white px-4 py-3 border-b border-gray-100">
          <View className="flex items-center gap-2 bg-gray-100 rounded-lg px-3 py-2">
            <Search size={16} color="#9ca3af" />
            <Input
              className="flex-1 bg-transparent text-sm"
              placeholder="搜索订单号或商品"
              value={searchKeyword}
              onInput={(e) => setSearchKeyword(e.detail.value)}
            />
            {searchKeyword && (
              <View onClick={() => setSearchKeyword('')}>
                <X size={16} color="#9ca3af" />
              </View>
            )}
          </View>
        </View>
      )}

      {/* 统计卡片 */}
      <View className="bg-white px-4 py-3 border-b border-gray-100">
        <View className="flex items-center justify-between text-center">
          <View className="flex-1">
            <Text className="text-xl font-bold text-gray-800">{orderStats.total}</Text>
            <Text className="text-xs text-gray-500 mt-1">总订单</Text>
          </View>
          <View className="flex-1">
            <Text className="text-xl font-bold text-orange-500">{orderStats.pending + orderStats.paid_confirm}</Text>
            <Text className="text-xs text-gray-500 mt-1">待处理</Text>
          </View>
          <View className="flex-1">
            <Text className="text-xl font-bold text-green-500">{orderStats.completed}</Text>
            <Text className="text-xs text-gray-500 mt-1">已完成</Text>
          </View>
          <View className="flex-1">
            <Text className="text-xl font-bold text-red-600">¥{orderStats.totalAmount.toFixed(0)}</Text>
            <Text className="text-xs text-gray-500 mt-1">总消费</Text>
          </View>
        </View>
      </View>

      {/* 状态筛选 */}
      <View className="bg-white px-4 py-2 border-b border-gray-100 overflow-x-auto">
        <View className="flex items-center gap-3">
          {statusTabs.map((tab) => (
            <View
              key={tab.value}
              className={`flex-shrink-0 pb-2 border-b-2 transition-all ${
                currentStatus === tab.value ? 'border-red-600' : 'border-transparent'
              }`}
              onClick={() => setCurrentStatus(tab.value)}
            >
              <View className="flex items-center gap-1">
                <Text className={`text-sm font-medium ${
                  currentStatus === tab.value ? 'text-red-600' : 'text-gray-600'
                }`}
                >
                  {tab.label}
                </Text>
                {tab.value === 'pending' && orderStats.pending > 0 && (
                  <View className="px-2 py-1 bg-red-600 text-white rounded-full text-xs">
                    {orderStats.pending}
                  </View>
                )}
                {tab.value === 'paid_confirm' && orderStats.paid_confirm > 0 && (
                  <View className="px-2 py-1 bg-purple-600 text-white rounded-full text-xs">
                    {orderStats.paid_confirm}
                  </View>
                )}
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* 日期筛选 */}
      <View className="bg-white px-4 py-2 border-b border-gray-100">
        <View className="flex items-center gap-2">
          <Clock size={14} color="#9ca3af" />
          {dateFilterOptions.map((option) => (
            <View
              key={option.value}
              className={`px-3 py-1 rounded-full text-xs transition-all ${
                dateFilter === option.value
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-100 text-gray-600'
              }`}
              onClick={() => setDateFilter(option.value)}
            >
              <Text className={dateFilter === option.value ? 'text-white' : ''}>
                {option.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* 待处理提醒 */}
      {(orderStats.pending > 0 || orderStats.paid_confirm > 0) && (
        <View className="mx-4 mt-3 p-3 bg-orange-50 rounded-lg flex items-center gap-2">
          <View className="w-4 h-4 rounded-full bg-orange-500 flex items-center justify-center">
            <Text className="text-white text-xs">!</Text>
          </View>
          <Text className="text-xs text-orange-700 flex-1">
            您有 {orderStats.pending + orderStats.paid_confirm} 个订单待处理
          </Text>
        </View>
      )}

      {/* 刷新提示 */}
      {refreshing && (
        <View className="flex items-center justify-center py-2 bg-gray-50">
          <RefreshCw size={16} color="#dc2626" className="animate-spin mr-2" />
          <Text className="text-sm text-gray-500">刷新中...</Text>
        </View>
      )}

      {/* 筛选结果统计 */}
      <View className="px-4 py-2">
        <Text className="text-xs text-gray-500">
          共 {orders.length} 个订单
          {dateFilter !== 'all' && `（${dateFilterOptions.find(o => o.value === dateFilter)?.label}）`}
        </Text>
      </View>

      {orders.length === 0 ? (
        <View className="flex flex-col items-center justify-center py-20">
          <ClipboardList size={64} color="#d1d5db" />
          <Text className="block text-gray-500 mt-4">
            {searchKeyword ? '未找到相关订单' : '暂无订单'}
          </Text>
          {searchKeyword && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => setSearchKeyword('')}
            >
              清除搜索
            </Button>
          )}
        </View>
      ) : (
        <View className="px-4 space-y-3">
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
                  {order.order_items?.slice(0, 3).map((item, index) => (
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
                  {order.order_items && order.order_items.length > 3 && (
                    <Text className="text-xs text-gray-500">
                      ...还有 {order.order_items.length - 3} 件商品
                    </Text>
                  )}
                </View>

                {/* 支付截图提示 */}
                {order.status === 'paid_confirm' && order.payment_screenshots && order.payment_screenshots.length > 0 && (
                  <View className="flex items-center gap-2 mb-3 p-2 bg-purple-50 rounded-lg">
                    <Clock size={14} color="#8b5cf6" />
                    <Text className="text-xs text-purple-700">已上传支付凭证，等待商家确认</Text>
                  </View>
                )}

                {/* 订单底部 */}
                <View className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <View className="flex items-center gap-2">
                    <Clock size={12} color="#9ca3af" />
                    <Text className="text-xs text-gray-500">
                      {formatDate(order.created_at)}
                    </Text>
                  </View>
                  <View className="flex items-center gap-2">
                    <Text className="text-xs text-gray-500">共{order.order_items?.length || 0}件</Text>
                    <Text className="text-lg font-bold text-red-600">
                      ¥{order.total_amount}
                    </Text>
                  </View>
                </View>

                {/* 操作按钮 */}
                <View className="mt-3 flex justify-end gap-2">
                  {order.status === 'pending' && (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => cancelOrder(order.id, e)}
                      >
                        取消订单
                      </Button>
                      <Button
                        size="sm"
                        onClick={(e) => goToPayment(order.id, e)}
                      >
                        立即支付
                      </Button>
                    </>
                  )}
                  {order.status === 'shipped' && (
                    <Button
                      size="sm"
                      onClick={(e) => confirmReceive(order.id, e)}
                    >
                      确认收货
                    </Button>
                  )}
                  {order.status !== 'pending' && order.status !== 'shipped' && order.status !== 'cancelled' && (
                    <View className="flex items-center text-xs text-gray-500">
                      <Text>查看详情</Text>
                      <ChevronRight size={14} color="#9ca3af" />
                    </View>
                  )}
                </View>
              </CardContent>
            </Card>
          ))}
          
          {/* 刷新按钮 */}
          <View className="py-4">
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
        </View>
      )}
    </View>
  )
}
