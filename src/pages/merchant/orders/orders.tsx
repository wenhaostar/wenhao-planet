import { View, Text, Image } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { ClipboardList, Wallet, LogOut } from 'lucide-react-taro'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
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

const orderStatusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  pending: { label: '待支付', variant: 'secondary' },
  paid: { label: '已支付', variant: 'default' },
  shipped: { label: '已发货', variant: 'outline' },
  completed: { label: '已完成', variant: 'default' },
  cancelled: { label: '已取消', variant: 'destructive' }
}

const rechargeStatusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' }> = {
  pending: { label: '待确认', variant: 'secondary' },
  paid: { label: '已完成', variant: 'default' },
  failed: { label: '失败', variant: 'destructive' }
}

export default function MerchantOrders() {
  const [activeTab, setActiveTab] = useState('orders')
  const [orders, setOrders] = useState<Order[]>([])
  const [recharges, setRecharges] = useState<RechargeRecord[]>([])
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    checkAuth()
  }, [])

  useEffect(() => {
    if (activeTab === 'orders') {
      loadOrders()
    } else {
      loadRecharges()
    }
    // 5秒轮询一次
    const timer = setInterval(() => {
      if (activeTab === 'orders') {
        loadOrders()
      } else {
        loadRecharges()
      }
    }, 5000)
    return () => clearInterval(timer)
  }, [activeTab, statusFilter])

  const checkAuth = () => {
    const token = Taro.getStorageSync('merchantToken')
    if (!token) {
      Taro.redirectTo({ url: '/pages/merchant/login/login' })
    }
  }

  const loadOrders = async () => {
    try {
      const res = await Network.request({
        url: '/api/merchant/orders',
        method: 'GET',
        data: statusFilter === 'all' ? {} : { status: statusFilter }
      })

      console.log('商家订单列表响应:', res.data)
      if (res.data?.data) {
        setOrders(res.data.data)
      }
    } catch (error) {
      console.error('加载订单失败:', error)
    }
  }

  const loadRecharges = async () => {
    try {
      const res = await Network.request({
        url: '/api/balance/recharge/all',
        method: 'GET',
        data: statusFilter === 'all' ? {} : { status: statusFilter }
      })

      console.log('充值记录响应:', res.data)
      if (res.data?.data) {
        setRecharges(res.data.data)
      }
    } catch (error) {
      console.error('加载充值记录失败:', error)
    }
  }

  const confirmPayment = async (orderId: string) => {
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

  const confirmRecharge = async (rechargeId: string) => {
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

  const getOrderStatusBadge = (status: string) => {
    const config = orderStatusConfig[status] || { label: status, variant: 'outline' as const }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  const getRechargeStatusBadge = (status: string) => {
    const config = rechargeStatusConfig[status] || { label: status, variant: 'secondary' as const }
    return <Badge variant={config.variant}>{config.label}</Badge>
  }

  return (
    <View className="min-h-screen bg-gray-50">
      {/* 顶部标签切换 */}
      <View className="bg-white px-4 py-3 flex items-center justify-between">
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
        <View onClick={handleLogout}>
          <LogOut size={20} color="#6b7280" />
        </View>
      </View>

      {/* 状态筛选 */}
      <View className="bg-white px-4 py-2 border-t border-gray-100">
        <Tabs value={statusFilter} onValueChange={setStatusFilter}>
          <TabsList>
            <TabsTrigger value="all">全部</TabsTrigger>
            <TabsTrigger value="pending">待处理</TabsTrigger>
            <TabsTrigger value="paid">已完成</TabsTrigger>
          </TabsList>
        </Tabs>
      </View>

      {/* 订单列表 */}
      {activeTab === 'orders' && (
        <View className="p-4 space-y-3">
          {orders.length === 0 ? (
            <View className="flex flex-col items-center justify-center py-20">
              <ClipboardList size={64} color="#d1d5db" />
              <Text className="block text-gray-500 mt-4">暂无订单</Text>
            </View>
          ) : (
            orders.map((order) => (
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
                        <Text>{item.product_name} x{item.quantity}</Text>
                        <Text>¥{item.price}</Text>
                      </View>
                    ))}
                  </View>

                  {/* 支付截图 */}
                  {order.payment_screenshots && order.payment_screenshots.length > 0 && (
                    <View className="mb-3">
                      <Text className="text-xs text-gray-500 mb-1">支付截图:</Text>
                      <View className="flex gap-2">
                        {order.payment_screenshots.map((url, idx) => (
                          <Image
                            key={idx}
                            src={url}
                            className="w-16 h-16 rounded"
                            mode="aspectFill"
                          />
                        ))}
                      </View>
                    </View>
                  )}

                  <View className="flex items-center justify-between pt-2 border-t border-gray-100">
                    <Text className="text-xs text-gray-500">
                      {new Date(order.created_at).toLocaleString('zh-CN')}
                    </Text>
                    <Text className="text-lg font-bold text-red-600">¥{order.total_amount}</Text>
                  </View>

                  {order.status === 'pending' && (
                    <Button
                      className="w-full mt-3"
                      size="sm"
                      onClick={() => confirmPayment(order.id)}
                    >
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
          {recharges.length === 0 ? (
            <View className="flex flex-col items-center justify-center py-20">
              <Wallet size={64} color="#d1d5db" />
              <Text className="block text-gray-500 mt-4">暂无充值记录</Text>
            </View>
          ) : (
            recharges.map((record) => (
              <Card key={record.id}>
                <CardContent className="p-4">
                  <View className="flex items-center justify-between mb-2">
                    <Text className="text-xs text-gray-500">用户: {record.user_id}</Text>
                    {getRechargeStatusBadge(record.status)}
                  </View>

                  {/* 支付截图 */}
                  {record.payment_screenshot && (
                    <View className="my-3">
                      <Text className="text-xs text-gray-500 mb-1">支付截图:</Text>
                      <Image
                        src={record.payment_screenshot}
                        className="w-full h-40 rounded"
                        mode="aspectFit"
                      />
                    </View>
                  )}

                  <View className="flex items-center justify-between pt-2 border-t border-gray-100">
                    <Text className="text-xs text-gray-500">
                      {new Date(record.created_at).toLocaleString('zh-CN')}
                    </Text>
                    <Text className="text-lg font-bold text-red-600">¥{record.amount}</Text>
                  </View>

                  {record.status === 'pending' && (
                    <Button
                      className="w-full mt-3"
                      size="sm"
                      onClick={() => confirmRecharge(record.id)}
                    >
                      确认充值
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </View>
      )}
    </View>
  )
}
