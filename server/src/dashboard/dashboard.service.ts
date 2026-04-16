import { Injectable } from '@nestjs/common'
import { getSupabaseClient } from '@/storage/database/supabase-client'

@Injectable()
export class DashboardService {
  async getDashboardData(merchant_id: string) {
    const client = getSupabaseClient()
    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000 - 1)
    
    const yesterdayStart = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000)
    const yesterdayEnd = new Date(todayStart.getTime() - 1)
    
    const weekStart = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000)
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

    // 今日数据
    const { data: todayOrders } = await client
      .from('orders')
      .select('*')
      .eq('merchant_id', merchant_id)
      .gte('created_at', todayStart.toISOString())
      .lte('created_at', todayEnd.toISOString())
      .eq('status', 'paid')

    const todayRevenue = todayOrders?.reduce((sum, o) => sum + parseFloat(o.total_amount || '0'), 0) || 0
    const todayCustomers = new Set(todayOrders?.map(o => o.user_id) || []).size
    const avgOrderValue = (todayOrders?.length || 0) > 0 ? todayRevenue / todayOrders!.length : 0

    // 昨日数据
    const { data: yesterdayOrders } = await client
      .from('orders')
      .select('*')
      .eq('merchant_id', merchant_id)
      .gte('created_at', yesterdayStart.toISOString())
      .lte('created_at', yesterdayEnd.toISOString())
      .eq('status', 'paid')

    const yesterdayRevenue = yesterdayOrders?.reduce((sum, o) => sum + parseFloat(o.total_amount || '0'), 0) || 0

    // 本周数据
    const { data: weekOrders } = await client
      .from('orders')
      .select('*')
      .eq('merchant_id', merchant_id)
      .gte('created_at', weekStart.toISOString())
      .eq('status', 'paid')

    const weekRevenue = weekOrders?.reduce((sum, o) => sum + parseFloat(o.total_amount || '0'), 0) || 0

    // 本月数据
    const { data: monthOrders } = await client
      .from('orders')
      .select('*')
      .eq('merchant_id', merchant_id)
      .gte('created_at', monthStart.toISOString())
      .eq('status', 'paid')

    const monthRevenue = monthOrders?.reduce((sum, o) => sum + parseFloat(o.total_amount || '0'), 0) || 0

    // 热销商品 - 通过订单和订单项关联查询
    const { data: topProducts } = await client
      .from('order_items')
      .select('product_id, product_name, quantity, price')
      .order('quantity', { ascending: false })
      .limit(5)

    // 最近订单
    const { data: recentOrders } = await client
      .from('orders')
      .select('id, created_at, total_amount, status')
      .eq('merchant_id', merchant_id)
      .order('created_at', { ascending: false })
      .limit(10)

    // 待处理订单数量
    const { data: pendingOrders } = await client
      .from('orders')
      .select('id')
      .eq('merchant_id', merchant_id)
      .in('status', ['pending', 'paid_confirm'])

    const pendingCount = pendingOrders?.length || 0

    return {
      code: 200,
      data: {
        today: {
          revenue: todayRevenue.toFixed(2),
          orders: todayOrders?.length || 0,
          customers: todayCustomers,
          avgOrderValue: avgOrderValue.toFixed(2)
        },
        yesterday: {
          revenue: yesterdayRevenue.toFixed(2),
          orders: yesterdayOrders?.length || 0
        },
        week: {
          revenue: weekRevenue.toFixed(2),
          orders: weekOrders?.length || 0
        },
        month: {
          revenue: monthRevenue.toFixed(2),
          orders: monthOrders?.length || 0
        },
        pendingCount,
        topProducts: (topProducts || []).map(p => ({
          id: p.product_id,
          name: p.product_name,
          sales: p.quantity,
          revenue: (p.quantity * parseFloat(p.price || '0')).toFixed(2)
        })),
        recentOrders: (recentOrders || []).map(o => ({
          id: o.id,
          created_at: o.created_at,
          total_amount: o.total_amount,
          status: this.getStatusText(o.status)
        }))
      }
    }
  }

  private getStatusText(status: string): string {
    const statusMap: Record<string, string> = {
      'pending': '待支付',
      'paid': '已支付',
      'shipped': '已发货',
      'completed': '已完成',
      'cancelled': '已取消'
    }
    return statusMap[status] || status
  }
}
