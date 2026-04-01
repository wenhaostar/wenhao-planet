import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import * as crypto from 'crypto';

@Injectable()
export class MerchantService {
  async login(username: string, password: string) {
    const client = getSupabaseClient();

    // 查询商家信息
    const { data: merchant, error } = await client
      .from('merchants')
      .select('id, username, password_hash, name, payment_qr_code_url')
      .eq('username', username)
      .maybeSingle();

    if (error) {
      throw new Error(`查询商家信息失败: ${error.message}`);
    }

    if (!merchant) {
      throw new Error('商家账号不存在');
    }

    // 简单的密码验证（实际项目应使用 bcrypt）
    const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
    if (merchant.password_hash !== passwordHash) {
      throw new Error('密码错误');
    }

    // 生成 token（实际项目应使用 JWT）
    const token = crypto.randomBytes(32).toString('hex');

    return {
      token,
      merchant: {
        id: merchant.id,
        username: merchant.username,
        name: merchant.name,
      },
    };
  }

  async getPaymentQrCode() {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('merchants')
      .select('payment_qr_code_url')
      .maybeSingle();

    if (error) {
      throw new Error(`查询收款码失败: ${error.message}`);
    }

    return {
      qr_code_url: data?.payment_qr_code_url || '',
    };
  }

  async getOrders(status?: string) {
    const client = getSupabaseClient();

    let query = client
      .from('orders')
      .select(
        `id, order_no, user_id, total_amount, status, created_at,
         order_items(id, product_name, quantity, price)`
      )
      .order('created_at', { ascending: false });

    if (status && status !== 'all') {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`查询订单列表失败: ${error.message}`);
    }

    return data;
  }

  async confirmPayment(orderId: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('orders')
      .update({
        status: 'paid',
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId)
      .eq('status', 'pending')
      .select()
      .single();

    if (error) {
      throw new Error(`确认收款失败: ${error.message}`);
    }

    return data;
  }

  async markShipped(orderId: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('orders')
      .update({
        status: 'shipped',
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId)
      .eq('status', 'paid')
      .select()
      .single();

    if (error) {
      throw new Error(`标记发货失败: ${error.message}`);
    }

    return data;
  }
}
