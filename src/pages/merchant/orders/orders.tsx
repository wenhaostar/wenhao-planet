import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect, useCallback } from 'react'
import { ClipboardList, Wallet, LogOut, RefreshCw, Clock, CircleCheck, Search } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Network } from '@/network'

interface Order {
  id: string
  order_no: string
  user_id: string
  status: string
  total_amount: string
  created_at: string
  payment_screenshots: string[]
  order_items: Array<{
    product_name: string
    quantity: number
    price: string
  }>
}

interface RechargeRecord {
  id: string
  user_id: string
  amount: string
  status: string
  payment_screenshot: string
  created_at: string
}

const orderStatusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; color: string }> = {
  pending: { label: '待支付', variant: 'secondary', color: '#f59e0b' },
  paid_confirm: { label: '待确认', variant: 'secondary', color: '#f59e0b' },
  paid: { label: '已支付', variant: 'default', color: '#22c55e' },
  shipped: { label: '已发货', variant: 'outline', color: '#3b82f6' },
  completed: { label: '已完成', variant: 'default', color: '#22c55e' },
  cancelled: { label: '已取消', variant: 'destructive', color: '#ef4444' }
}

const rechargeStatusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive'; color: string }> = {
  pending: { label: '待确认', variant: 'secondary', color: '#f59e0b' },
  paid: { label: '已完成', variant: 'default', color: '#22c55e' },
  failed: { label: '失败', variant: 'destructive', color: '#ef4444' }
}

export default function MerchantOrders() {
  const [activeTab, setActiveTab] = useState('orders')
  const [orders, setOrders] = useState<Order[]>([])
  const [recharges, setRecharges] = useState<RechargeRecord[]>([])
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  
  // 搜索和时间筛选
  const [searchKeyword, setSearchKeyword] = useState('')
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'month' | 'all'>('all')

  // 统计数据
  const [orderStats, setOrderStats] = useState({
    total: 0,
    pending: 0,
    paid: 0,
    totalAmount: 0
  })
  const [rechargeStats, setRechargeStats] = useState({
    total: 0,
    pending: 0,
    totalAmount: 0
  })

  const pollingRef = useCallback(() => {
    if (activeTab === 'orders') {
      loadOrders(false)
    } else {
      loadRecharges(false)
    }
  }, [activeTab, statusFilter])

  useEffect(() => {
    checkAuth()
  }, [])

  useEffect(() => {
    if (activeTab === 'orders') {
      loadOrders()
    } else {
      loadRecharges()
    }
    // 10秒轮询一次
    const timer = setInterval(pollingRef, 10000)
    return () => clearInterval(timer)
  }, [activeTab, statusFilter])

  const checkAuth = () => {
    const token = Taro.getStorageSync('merchantToken')
    if (!token) {
      Taro.redirectTo({ url: '/pages/merchant/login/login' })
    }
  }

  const loadOrders = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true)
      const res = await Network.request({
        url: '/api/merchant/orders',
        method: 'GET',
        data: statusFilter === 'all' ? {} : { status: statusFilter }
      })

      console.log('商家订单列表响应:', res.data)
      if (res.data?.data) {
        setOrders(res.data.data)
        // 计算统计数据
        const allOrders = res.data.data
        setOrderStats({
          total: allOrders.length,
          pending: allOrders.filter((o: Order) => o.status === 'pending' || o.status === 'paid_confirm').length,
          paid: allOrders.filter((o: Order) => o.status === 'paid').length,
          totalAmount: allOrders.reduce((sum: number, o: Order) => sum + parseFloat(o.total_amount), 0)
        })
      }
    } catch (error) {
      console.error('加载订单失败:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const loadRecharges = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true)
      const res = await Network.request({
        url: '/api/balance/recharge/all',
        method: 'GET',
        data: statusFilter === 'all' ? {} : { status: statusFilter }
      })

      console.log('充值记录响应:', res.data)
      if (res.data?.data) {
        setRecharges(res.data.data)
        // 计算统计数据
        const allRecharges = res.data.data
        setRechargeStats({
          total: allRecharges.length,
          pending: allRecharges.filter((r: RechargeRecord) => r.status === 'pending').length,
          totalAmount: allRecharges.reduce((sum: number, r: RechargeRecord) => sum + parseFloat(r.amount), 0)
        })
      }
    } catch (error) {
      console.error('加载充值记录失败:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  // 获取日期范围
  const getDateRange = () => {
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    
    switch (dateFilter) {
      case 'today':
        return { start: today, end: new Date(today.getTime() + 24 * 60 * 60 * 1000) }
      case 'week':
        return { start: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000), end: today }
      case 'month':
        return { start: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000), end: today }
      default:
        return null
    }
  }

  // 筛选后的订单列表
  const getFilteredOrders = () => {
    return orders.filter(order => {
      // 搜索过滤（订单号）
      if (searchKeyword && !order.order_no.toLowerCase().includes(searchKeyword.toLowerCase())) {
        return false
      }
      // 状态过滤
      if (statusFilter !== 'all') {
        if (statusFilter === 'pending' && order.status !== 'pending' && order.status !== 'paid_confirm') {
          return false
        }
        if (statusFilter === 'paid' && order.status !== 'paid' && order.status !== 'shipped' && order.status !== 'completed') {
          return false
        }
      }
      // 日期过滤
      const dateRange = getDateRange()
      if (dateRange) {
        const orderDate = new Date(order.created_at)
        if (orderDate < dateRange.start || orderDate >= dateRange.end) {
          return false
        }
      }
      return true
    })
  }

  // 筛选后的充值记录
  const getFilteredRecharges = () => {
    return recharges.filter(recharge => {
      // 搜索过滤
      if (searchKeyword && !recharge.id.toLowerCase().includes(searchKeyword.toLowerCase())) {
        return false
      }
      // 状态过滤
      if (statusFilter !== 'all' && recharge.status !== statusFilter) {
        return false
      }
      // 日期过滤
      const dateRange = getDateRange()
      if (dateRange) {
        const rechargeDate = new Date(recharge.created_at)
        if (rechargeDate < dateRange.start || rechargeDate >= dateRange.end) {
          return false
        }
      }
      return true
    })
  }

  // 获取筛选后的统计
  const getFilteredStats = () => {
    const filteredOrders = getFilteredOrders()
    return {
      total: filteredOrders.length,
      pending: filteredOrders.filter((o: Order) => o.status === 'pending' || o.status === 'paid_confirm').length,
      paid: filteredOrders.filter((o: Order) => o.status === 'paid').length,
      totalAmount: filteredOrders.reduce((sum: number, o: Order) => sum + parseFloat(o.total_amount), 0)
    }
  }

  const onRefresh = async () => {
    setRefreshing(true)
    if (activeTab === 'orders') {
      await loadOrders(false)
    } else {
      await loadRecharges(false)
    }
    Taro.showToast({ title: '刷新成功', icon: 'success' })
  }

  const confirmPayment = async (orderId: string) => {
    Taro.showModal({
      title: '确认收款',
      content: '确定已收到付款吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await Network.request({
              url: `/api/merchant/orders/${orderId}/confirm`,
              method: 'PUT'
            })
            Taro.showToast({ title: '已确认收款', icon: 'success' })
            loadOrders()
          } catch (error) {
            console.error('确认收款失败:', error)
            Taro.showToast({ title: '操作失败', icon: 'none' })
          }
        }
      }
    })
  }

  const confirmRecharge = async (rechargeId: string) => {
    Taro.showModal({
      title: '确认充值',
      content: '确定已收到充值款项吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await Network.request({
              url: `/api/balance/recharge/${rechargeId}/confirm`,
              method: 'PUT'
            })
            Taro.showToast({ title: '已确认充值', icon: 'success' })
            loadRecharges()
          } catch (error) {
            console.error('确认充值失败:', error)
            Taro.showToast({ title: '操作失败', icon: 'none' })
          }
        }
      }
    })
  }

  const handleLogout = () => {
    Taro.showModal({
      title: '提示',
      content: '是否退出登录？',
      success: (res) => {
        if (res.confirm) {
          Taro.removeStorageSync('merchantToken')
          Taro.removeStorageSync('merchantInfo')
          Taro.redirectTo({ url: '/pages/merchant/login/login' })
        }
      }
    })
  }

  const previewImage = (urls: string[], current: string) => {
    Taro.previewImage({
      urls,
      current
    })
  }

  const getOrderStatusBadge = (status: string) => {
    const config = orderStatusConfig[status] || { label: status, variant: 'outline' as const, color: '#6b7280' }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const getRechargeStatusBadge = (status: string) => {
    const config = rechargeStatusConfig[status] || { label: status, variant: 'secondary' as const, color: '#6b7280' }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const mins = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)
    
    if (mins < 1) return '刚刚'
    if (mins < 60) return `${mins}分钟前`
    if (hours < 24) return `${hours}小时前`
    if (days < 7) return `${days}天前`
    return date.toLocaleDateString('zh-CN')
  }

  // 渲染骨架屏
  const renderSkeleton = () => (
    <View className="min-h-screen bg-gray-50">
      <View className="bg-white px-4 py-3 border-b border-gray-100">
        <Skeleton className="h-8 w-48" />
      </View>
      <View className="p-4 space-y-3">
        {[1, 2, 3].map(i => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-4 w-32 mb-3" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-10 w-24 mt-3" />
            </CardContent>
          </Card>
        ))}
      </View>
    </View>
  )

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 顶部标题栏 */}
      <View className="bg-white px-4 py-3 flex items-center justify-between border-b border-gray-100">
        <View className="flex gap-4">
          <View
            className={`pb-2 ${activeTab === 'orders' ? 'border-b-2 border-red-600' : ''}`}
            onClick={() => {
              setActiveTab('orders')
              setStatusFilter('all')
            }}
          >
            <Text className={activeTab === 'orders' ? 'text-red-600 font-semibold' : 'text-gray-600'}>
              订单管理
            </Text>
          </View>
          <View
            className={`pb-2 ${activeTab === 'recharges' ? 'border-b-2 border-red-600' : ''}`}
            onClick={() => {
              setActiveTab('recharges')
              setStatusFilter('all')
            }}
          >
            <Text className={activeTab === 'recharges' ? 'text-red-600 font-semibold' : 'text-gray-600'}>
              充值管理
            </Text>
          </View>
        </View>
        <View className="flex items-center gap-3">
          <View onClick={onRefresh}>
            <RefreshCw size={20} color="#6b7280" className={refreshing ? 'animate-spin' : ''} />
          </View>
          <View onClick={handleLogout}>
            <LogOut size={20} color="#6b7280" />
          </View>
        </View>
      </View>

      {/* 统计卡片 */}
      {activeTab === 'orders' && (
        <View className="bg-white px-4 py-3 border-b border-gray-100">
          <View className="grid grid-cols-4 gap-2">
            <View className="text-center">
              <Text className="text-xl font-bold text-gray-800">{orderStats.total}</Text>
              <Text className="text-xs text-gray-500">总订单</Text>
            </View>
            <View className="text-center">
              <Text className="text-xl font-bold text-orange-500">{orderStats.pending}</Text>
              <Text className="text-xs text-gray-500">待处理</Text>
            </View>
            <View className="text-center">
              <Text className="text-xl font-bold text-green-500">{orderStats.paid}</Text>
              <Text className="text-xs text-gray-500">已完成</Text>
            </View>
            <View className="text-center">
              <Text className="text-xl font-bold text-red-600">¥{orderStats.totalAmount.toFixed(0)}</Text>
              <Text className="text-xs text-gray-500">总金额</Text>
            </View>
          </View>
        </View>
      )}

      {activeTab === 'recharges' && (
        <View className="bg-white px-4 py-3 border-b border-gray-100">
          <View className="grid grid-cols-3 gap-2">
            <View className="text-center">
              <Text className="text-xl font-bold text-gray-800">{rechargeStats.total}</Text>
              <Text className="text-xs text-gray-500">总记录</Text>
            </View>
            <View className="text-center">
              <Text className="text-xl font-bold text-orange-500">{rechargeStats.pending}</Text>
              <Text className="text-xs text-gray-500">待确认</Text>
            </View>
            <View className="text-center">
              <Text className="text-xl font-bold text-red-600">¥{rechargeStats.totalAmount.toFixed(0)}</Text>
              <Text className="text-xs text-gray-500">总金额</Text>
            </View>
          </View>
        </View>
      )}

      {/* 状态筛选 */}
      <View className="bg-white px-4 py-2 border-b border-gray-100">
        <Tabs value={statusFilter} onValueChange={setStatusFilter}>
          <TabsList>
            <TabsTrigger value="all">全部</TabsTrigger>
            <TabsTrigger value="pending">
              待处理
              {activeTab === 'orders' && orderStats.pending > 0 && (
                <View className="ml-1 px-1 bg-red-600 rounded-full">
                  <Text className="text-xs text-white">{orderStats.pending}</Text>
                </View>
              )}
              {activeTab === 'recharges' && rechargeStats.pending > 0 && (
                <View className="ml-1 px-1 bg-red-600 rounded-full">
                  <Text className="text-xs text-white">{rechargeStats.pending}</Text>
                </View>
              )}
            </TabsTrigger>
            <TabsTrigger value="paid">已完成</TabsTrigger>
          </TabsList>
        </Tabs>
      </View>

      {/* 搜索和日期筛选 */}
      <View className="bg-white px-4 py-2 border-b border-gray-100">
        {/* 搜索框 */}
        <View className="flex items-center gap-2 mb-2">
          <View className="flex-1 bg-gray-100 rounded-lg px-3 py-2 flex items-center">
            <Search size={16} color="#9ca3af" />
            <Input
              className="flex-1 ml-2 bg-transparent"
              placeholder="搜索订单号"
              value={searchKeyword}
              onInput={(e) => setSearchKeyword(e.detail.value)}
            />
          </View>
        </View>
        
        {/* 日期筛选 */}
        <View className="flex gap-2">
          <View
            className={`px-3 py-1 rounded-full text-xs ${dateFilter === 'all' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600'}`}
            onClick={() => setDateFilter('all')}
          >
            <Text className={dateFilter === 'all' ? 'text-white' : ''}>全部</Text>
          </View>
          <View
            className={`px-3 py-1 rounded-full text-xs ${dateFilter === 'today' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600'}`}
            onClick={() => setDateFilter('today')}
          >
            <Text className={dateFilter === 'today' ? 'text-white' : ''}>今日</Text>
          </View>
          <View
            className={`px-3 py-1 rounded-full text-xs ${dateFilter === 'week' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600'}`}
            onClick={() => setDateFilter('week')}
          >
            <Text className={dateFilter === 'week' ? 'text-white' : ''}>近7天</Text>
          </View>
          <View
            className={`px-3 py-1 rounded-full text-xs ${dateFilter === 'month' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600'}`}
            onClick={() => setDateFilter('month')}
          >
            <Text className={dateFilter === 'month' ? 'text-white' : ''}>近30天</Text>
          </View>
        </View>
      </View>

      {/* 筛选结果统计 */}
      {activeTab === 'orders' && (
        <View className="bg-gray-50 px-4 py-2 border-b border-gray-100">
          <Text className="text-xs text-gray-500">
            共 {getFilteredOrders().length} 个订单，金额 ¥{getFilteredStats().totalAmount.toFixed(2)}
            {dateFilter !== 'all' && `（${dateFilter === 'today' ? '今日' : dateFilter === 'week' ? '近7天' : '近30天'}）`}
          </Text>
        </View>
      )}

      {/* 刷新提示 */}
      {refreshing && (
        <View className="flex items-center justify-center py-2 bg-gray-100">
          <RefreshCw size={16} color="#dc2626" className="animate-spin mr-2" />
          <Text className="text-sm text-gray-500">刷新中...</Text>
        </View>
      )}

      {loading && !refreshing ? renderSkeleton() : (
        <>
          {/* 订单列表 */}
          {activeTab === 'orders' && (
            <View className="p-4 space-y-3">
              {getFilteredOrders().length === 0 ? (
                <View className="flex flex-col items-center justify-center py-20">
                  <ClipboardList size={64} color="#d1d5db" />
                  <Text className="block text-gray-500 mt-4">暂无订单</Text>
                </View>
              ) : (
                getFilteredOrders().map((order) => (
                  <Card key={order.id}>
                    <CardContent className="p-4">
                      <View className="flex items-center justify-between mb-2">
                        <Text className="text-xs text-gray-500">订单号: {order.order_no}</Text>
                        {getOrderStatusBadge(order.status)}
                      </View>

                      <Text className="text-xs text-gray-400">用户: {order.user_id}</Text>

                      <View className="space-y-1 my-2">
                        {order.order_items?.map((item, index) => (
                          <View key={index} className="flex justify-between text-sm">
                            <Text className="text-gray-700">{item.product_name} x{item.quantity}</Text>
                            <Text className="text-gray-600">¥{item.price}</Text>
                          </View>
                        ))}
                      </View>

                      {/* 支付截图 */}
                      {order.payment_screenshots && order.payment_screenshots.length > 0 && (
                        <View className="mb-3">
                          <Text className="text-xs text-gray-500 mb-2">支付截图:</Text>
                          <View className="flex gap-2">
                            {order.payment_screenshots.map((url, idx) => (
                              <View
                                key={idx}
                                className="w-16 h-16 rounded overflow-hidden"
                                onClick={() => previewImage(order.payment_screenshots, url)}
                              >
                                <Image
                                  src={url}
                                  className="w-full h-full"
                                  mode="aspectFill"
                                />
                              </View>
                            ))}
                          </View>
                        </View>
                      )}

                      <View className="flex items-center justify-between pt-2 border-t border-gray-100">
                        <View className="flex items-center gap-1">
                          <Clock size={12} color="#9ca3af" />
                          <Text className="text-xs text-gray-500">
                            {formatDate(order.created_at)}
                          </Text>
                        </View>
                        <Text className="text-lg font-bold text-red-600">¥{order.total_amount}</Text>
                      </View>

                      {/* 待支付或待确认状态的订单显示确认收款按钮 */}
                      {(order.status === 'pending' || order.status === 'paid_confirm') && (
                        <Button
                          className="w-full mt-3"
                          size="sm"
                          onClick={() => confirmPayment(order.id)}
                        >
                          <CircleCheck size={16} color="#fff" className="mr-2" />
                          确认收款
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </View>
          )}

          {/* 充值记录列表 */}
          {activeTab === 'recharges' && (
            <View className="p-4 space-y-3">
              {getFilteredRecharges().length === 0 ? (
                <View className="flex flex-col items-center justify-center py-20">
                  <Wallet size={64} color="#d1d5db" />
                  <Text className="block text-gray-500 mt-4">暂无充值记录</Text>
                </View>
              ) : (
                getFilteredRecharges().map((record) => (
                  <Card key={record.id}>
                    <CardContent className="p-4">
                      <View className="flex items-center justify-between mb-2">
                        <Text className="text-xs text-gray-500">用户: {record.user_id}</Text>
                        {getRechargeStatusBadge(record.status)}
                      </View>

                      {/* 支付截图 */}
                      {record.payment_screenshot && (
                        <View className="my-3">
                          <Text className="text-xs text-gray-500 mb-2">支付截图:</Text>
                          <View
                            className="w-full h-40 rounded overflow-hidden"
                            onClick={() => previewImage([record.payment_screenshot], record.payment_screenshot)}
                          >
                            <Image
                              src={record.payment_screenshot}
                              className="w-full h-full"
                              mode="aspectFit"
                            />
                          </View>
                        </View>
                      )}

                      <View className="flex items-center justify-between pt-2 border-t border-gray-100">
                        <View className="flex items-center gap-1">
                          <Clock size={12} color="#9ca3af" />
                          <Text className="text-xs text-gray-500">
                            {formatDate(record.created_at)}
                          </Text>
                        </View>
                        <Text className="text-lg font-bold text-red-600">¥{record.amount}</Text>
                      </View>

                      {record.status === 'pending' && (
                        <Button
                          className="w-full mt-3"
                          size="sm"
                          onClick={() => confirmRecharge(record.id)}
                        >
                          <CircleCheck size={16} color="#fff" className="mr-2" />
                          确认充值
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </View>
          )}
        </>
      )}
    </View>
  )
}
