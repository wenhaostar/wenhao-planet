import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class OrdersService {
  async findAll(userId: string, page: number = 1, pageSize: number = 10) {
    const client = getSupabaseClient();
    const offset = (page - 1) * pageSize;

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

  async findOne(id: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('orders')
      .select(
        `id, order_no, user_id, total_amount, status, payment_proof_url, created_at,
         order_items(id, product_name, quantity, price)`
      )
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error(`查询订单详情失败: ${error.message}`);
    }

    return data;
  }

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

    return {
      order_id: order.id,
      order_no: orderNo,
    };
  }

  async updateStatus(id: string, status: string) {
    const client = getSupabaseClient();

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

    return data;
  }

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
}
