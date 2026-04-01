import { Injectable } from '@nestjs/common'
import { db } from '../storage/database'
import { orders, orderItems, products } from '../storage/database/shared/schema'
import { and, gte, lte, eq, sql, desc } from 'drizzle-orm'

@Injectable()
export class DashboardService {
  async getDashboardData(merchantId: string) {
    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000 - 1)
    
    const yesterdayStart = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000)
    const yesterdayEnd = new Date(todayStart.getTime() - 1)
    
    const weekStart = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000)
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

    // 今日数据
    const todayOrders = await db
      .select()
      .from(orders)
      .where(and(
        eq(orders.merchantId, merchantId),
        gte(orders.createdAt, todayStart),
        lte(orders.createdAt, todayEnd),
        eq(orders.status, 'paid')
      ))

    const todayRevenue = todayOrders.reduce((sum, o) => sum + parseFloat(o.totalAmount), 0)
    const todayCustomers = new Set(todayOrders.map(o => o.userId)).size
    const avgOrderValue = todayOrders.length > 0 ? todayRevenue / todayOrders.length : 0

    // 昨日数据
    const yesterdayOrders = await db
      .select()
      .from(orders)
      .where(and(
        eq(orders.merchantId, merchantId),
        gte(orders.createdAt, yesterdayStart),
        lte(orders.createdAt, yesterdayEnd),
        eq(orders.status, 'paid')
      ))

    const yesterdayRevenue = yesterdayOrders.reduce((sum, o) => sum + parseFloat(o.totalAmount), 0)

    // 本周数据
    const weekOrders = await db
      .select()
      .from(orders)
      .where(and(
        eq(orders.merchantId, merchantId),
        gte(orders.createdAt, weekStart),
        eq(orders.status, 'paid')
      ))

    const weekRevenue = weekOrders.reduce((sum, o) => sum + parseFloat(o.totalAmount), 0)

    // 本月数据
    const monthOrders = await db
      .select()
      .from(orders)
      .where(and(
        eq(orders.merchantId, merchantId),
        gte(orders.createdAt, monthStart),
        eq(orders.status, 'paid')
      ))

    const monthRevenue = monthOrders.reduce((sum, o) => sum + parseFloat(o.totalAmount), 0)

    // 热销商品
    const topProductsData = await db
      .select({
        productId: orderItems.productId,
        productName: orderItems.productName,
        totalSales: sql<number>`SUM(${orderItems.quantity})`.as('total_sales'),
        totalRevenue: sql<string>`SUM(${orderItems.totalPrice})`.as('total_revenue')
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(and(
        eq(orders.merchantId, merchantId),
        gte(orders.createdAt, monthStart),
        eq(orders.status, 'paid')
      ))
      .groupBy(orderItems.productId, orderItems.productName)
      .orderBy(desc(sql`SUM(${orderItems.quantity})`))
      .limit(5)

    // 最近订单
    const recentOrdersData = await db
      .select({
        id: orders.id,
        createdAt: orders.createdAt,
        totalAmount: orders.totalAmount,
        status: orders.status
      })
      .from(orders)
      .where(eq(orders.merchantId, merchantId))
      .orderBy(desc(orders.createdAt))
      .limit(10)

    return {
      code: 200,
      data: {
        today: {
          revenue: todayRevenue.toFixed(2),
          orders: todayOrders.length,
          customers: todayCustomers,
          avgOrderValue: avgOrderValue.toFixed(2)
        },
        yesterday: {
          revenue: yesterdayRevenue.toFixed(2),
          orders: yesterdayOrders.length
        },
        week: {
          revenue: weekRevenue.toFixed(2),
          orders: weekOrders.length
        },
        month: {
          revenue: monthRevenue.toFixed(2),
          orders: monthOrders.length
        },
        topProducts: topProductsData.map(p => ({
          id: p.productId,
          name: p.productName,
          sales: Number(p.totalSales),
          revenue: p.totalRevenue
        })),
        recentOrders: recentOrdersData.map(o => ({
          id: o.id,
          created_at: o.createdAt.toISOString(),
          total_amount: o.totalAmount,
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
