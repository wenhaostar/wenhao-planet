import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class OrdersService {
  // 查询用户订单列表
  async findAll(userId: string, page: number = 1, pageSize: number = 10) {
    const client = getSupabaseClient();
    const offset = (page - 1) * pageSize;

    // 先检查并更新超时订单
    await this.checkAndUpdateExpiredOrders(userId);

    const { data, error, count } = await client
      .from('orders')
      .select(
        `id, order_no, user_id, total_amount, status, created_at,
         order_items(id, product_name, quantity, price)`,
        { count: 'exact' }
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(`查询订单列表失败: ${error.message}`);
    }

    return {
      data,
      total: count,
      page,
      pageSize,
    };
  }

  // 查询订单详情
  async findOne(id: string) {
    const client = getSupabaseClient();

    // 检查订单状态
    await this.checkOrderStatus(id);

    const { data, error } = await client
      .from('orders')
      .select(
        `id, order_no, user_id, total_amount, status, payment_proof_url, payment_screenshots, created_at,
         order_items(id, product_name, quantity, price)`
      )
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`查询订单详情失败: ${error.message}`);
    }

    return data;
  }

  // 创建订单
  async create(orderData: any) {
    const client = getSupabaseClient();

    // 生成订单号
    const orderNo = `ORD${Date.now()}${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // 创建订单
    const { data: order, error: orderError } = await client
      .from('orders')
      .insert({
        order_no: orderNo,
        user_id: orderData.user_id,
        address_id: orderData.address_id,
        total_amount: orderData.total_amount,
        status: 'pending',
      })
      .select()
      .single();

    if (orderError) {
      throw new Error(`创建订单失败: ${orderError.message}`);
    }

    // 创建订单明细
    const orderItems = orderData.items.map((item: any) => ({
      order_id: order.id,
      product_id: item.product_id,
      product_name: item.product_name,
      quantity: item.quantity,
      price: item.price,
    }));

    const { error: itemsError } = await client
      .from('order_items')
      .insert(orderItems);

    if (itemsError) {
      throw new Error(`创建订单明细失败: ${itemsError.message}`);
    }

    // 发送订单创建通知
    await this.sendNotification(orderData.user_id, '订单创建成功', `您的订单 ${orderNo} 已创建，请尽快支付`, 'order', order.id);

    return {
      order_id: order.id,
      order_no: orderNo,
    };
  }

  // 更新订单状态
  async updateStatus(id: string, status: string) {
    const client = getSupabaseClient();

    // 获取订单信息
    const { data: order } = await client
      .from('orders')
      .select('user_id, order_no')
      .eq('id', id)
      .single();

    const { data, error } = await client
      .from('orders')
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`更新订单状态失败: ${error.message}`);
    }

    // 发送状态变更通知
    if (order) {
      const statusMessages = {
        paid: '支付成功',
        completed: '订单已完成',
        cancelled: '订单已取消',
      };
      const message = statusMessages[status] || '订单状态已更新';
      await this.sendNotification(order.user_id, message, `您的订单 ${order.order_no} ${message}`, 'order', id);
    }

    return data;
  }

  // 获取订单状态
  async getStatus(id: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('orders')
      .select('id, status')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`查询订单状态失败: ${error.message}`);
    }

    return data;
  }

  // 检查订单状态（支付后自动确认）
  private async checkOrderStatus(orderId: string) {
    const client = getSupabaseClient();

    const { data: order } = await client
      .from('orders')
      .select('id, status, updated_at')
      .eq('id', orderId)
      .single();

    if (!order) return;

    // 如果订单已支付且超过7天，自动确认收货
    if (order.status === 'paid') {
      const updatedAt = new Date(order.updated_at);
      const now = new Date();
      const daysDiff = (now.getTime() - updatedAt.getTime()) / (1000 * 60 * 60 * 24);

      if (daysDiff >= 7) {
        await this.updateStatus(orderId, 'completed');
      }
    }
  }

  // 检查并更新超时订单
  private async checkAndUpdateExpiredOrders(userId: string) {
    const client = getSupabaseClient();

    // 查询pending状态的订单
    const { data: orders } = await client
      .from('orders')
      .select('id, created_at')
      .eq('user_id', userId)
      .eq('status', 'pending');

    if (!orders || orders.length === 0) return;

    const now = new Date();
    const expireMinutes = 30; // 30分钟超时

    for (const order of orders) {
      const createdAt = new Date(order.created_at);
      const minutesDiff = (now.getTime() - createdAt.getTime()) / (1000 * 60);

      if (minutesDiff >= expireMinutes) {
        // 超时取消订单
        await this.updateStatus(order.id, 'cancelled');
      }
    }
  }

  // 发送通知（内部方法）
  private async sendNotification(
    userId: string,
    title: string,
    content: string,
    type: string,
    relatedId?: string
  ) {
    const client = getSupabaseClient();

    try {
      await client.from('notifications').insert({
        user_id: userId,
        title,
        content,
        type,
        related_id: relatedId,
      });
    } catch (error) {
      console.error('发送通知失败:', error);
    }
  }

  // 商家获取订单列表
  async findMerchantOrders(merchantId: string, status?: string) {
    const client = getSupabaseClient();

    let query = client
      .from('orders')
      .select(`
        *,
        order_items (
          id,
          product_id,
          product_name,
          quantity,
          price
        )
      `)
      .order('created_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`获取订单列表失败: ${error.message}`);
    }

    return data;
  }
}
