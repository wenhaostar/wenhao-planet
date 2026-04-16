import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import * as crypto from 'crypto';

@Injectable()
export class MerchantService {
  // 商家登录
  async login(username: string, password: string) {
    const client = getSupabaseClient();

    const { data: merchant, error } = await client
      .from('merchants')
      .select('id, username, password_hash, name, payment_qr_code_url, account_type, parent_id')
      .eq('username', username)
      .maybeSingle();

    if (error) {
      throw new Error(`查询商家信息失败: ${error.message}`);
    }

    if (!merchant) {
      throw new Error('商家账号不存在');
    }

    const passwordHash = crypto.createHash('sha256').update(password).digest('hex');
    if (merchant.password_hash !== passwordHash) {
      throw new Error('密码错误');
    }

    const token = crypto.randomBytes(32).toString('hex');

    return {
      token,
      merchant: {
        id: merchant.id,
        username: merchant.username,
        name: merchant.name,
        account_type: merchant.account_type,
        parent_id: merchant.parent_id,
      },
    };
  }

  // 获取收款二维码
  async getPaymentQrCode(merchantId: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('merchants')
      .select('payment_qr_code_url')
      .eq('id', merchantId)
      .single();

    if (error) {
      throw new Error(`获取收款二维码失败: ${error.message}`);
    }

    return { payment_qr_code_url: data.payment_qr_code_url };
  }

  // 更新收款二维码
  async updatePaymentQrCode(merchantId: string, qrCodeUrl: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('merchants')
      .update({ payment_qr_code_url: qrCodeUrl, updated_at: new Date().toISOString() })
      .eq('id', merchantId)
      .select()
      .single();

    if (error) {
      throw new Error(`更新收款二维码失败: ${error.message}`);
    }

    return data;
  }

  // 创建子账号（仅母账号可操作）
  async createSubAccount(merchantId: string, username: string, password: string, name: string) {
    const client = getSupabaseClient();

    // 验证是否为母账号
    const { data: currentMerchant } = await client
      .from('merchants')
      .select('account_type')
      .eq('id', merchantId)
      .single();

    if (!currentMerchant || currentMerchant.account_type !== 'master') {
      throw new Error('只有母账号可以创建子账号');
    }

    // 检查用户名是否已存在
    const { data: existing } = await client
      .from('merchants')
      .select('id')
      .eq('username', username)
      .maybeSingle();

    if (existing) {
      throw new Error('用户名已存在');
    }

    const passwordHash = crypto.createHash('sha256').update(password).digest('hex');

    const { data, error } = await client
      .from('merchants')
      .insert({
        username,
        password_hash: passwordHash,
        name,
        account_type: 'sub',
        parent_id: merchantId,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`创建子账号失败: ${error.message}`);
    }

    return data;
  }

  // 获取所有子账号（仅母账号可操作）
  async getSubAccounts(merchantId: string) {
    const client = getSupabaseClient();

    const { data: currentMerchant } = await client
      .from('merchants')
      .select('account_type')
      .eq('id', merchantId)
      .single();

    if (!currentMerchant || currentMerchant.account_type !== 'master') {
      throw new Error('只有母账号可以查看子账号列表');
    }

    const { data, error } = await client
      .from('merchants')
      .select('id, username, name, account_type, created_at')
      .eq('parent_id', merchantId);

    if (error) {
      throw new Error(`获取子账号列表失败: ${error.message}`);
    }

    return data;
  }

  // 删除子账号（仅母账号可操作）
  async deleteSubAccount(merchantId: string, subAccountId: string) {
    const client = getSupabaseClient();

    const { data: currentMerchant } = await client
      .from('merchants')
      .select('account_type')
      .eq('id', merchantId)
      .single();

    if (!currentMerchant || currentMerchant.account_type !== 'master') {
      throw new Error('只有母账号可以删除子账号');
    }

    // 确认要删除的是自己的子账号
    const { data: subAccount } = await client
      .from('merchants')
      .select('id, parent_id')
      .eq('id', subAccountId)
      .single();

    if (!subAccount || subAccount.parent_id !== merchantId) {
      throw new Error('该账号不是您的子账号');
    }

    const { error } = await client
      .from('merchants')
      .delete()
      .eq('id', subAccountId);

    if (error) {
      throw new Error(`删除子账号失败: ${error.message}`);
    }

    return { success: true };
  }

  // 获取商品列表
  async getProducts(merchantId: string) {
    const client = getSupabaseClient();

    const { data: merchant } = await client
      .from('merchants')
      .select('account_type, parent_id')
      .eq('id', merchantId)
      .single();

    if (!merchant) {
      throw new Error('商家不存在');
    }

    const { data, error } = await client
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`获取商品列表失败: ${error.message}`);
    }

    return data;
  }

  // 更新商品上下架状态
  async updateProductStatus(merchantId: string, productId: string, isActive: boolean) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('products')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', productId)
      .select()
      .single();

    if (error) {
      throw new Error(`更新商品状态失败: ${error.message}`);
    }

    return data;
  }

  // 获取当日收款统计
  async getDailyRevenue(merchantId: string) {
    const client = getSupabaseClient();

    const { data: merchant } = await client
      .from('merchants')
      .select('account_type, parent_id')
      .eq('id', merchantId)
      .single();

    if (!merchant) {
      throw new Error('商家不存在');
    }

    // 获取今天的日期范围
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString();
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).toISOString();

    let query = client
      .from('orders')
      .select('id, order_no, total_amount, status, created_at')
      .eq('status', 'paid')
      .gte('created_at', startOfDay)
      .lt('created_at', endOfDay);

    // 如果是母账号，查询所有子账号的订单
    if (merchant.account_type === 'master') {
      // 获取所有子账号ID
      const { data: subAccounts } = await client
        .from('merchants')
        .select('id')
        .eq('parent_id', merchantId);

      const merchantIds = [merchantId, ...(subAccounts || []).map(a => a.id)];
      query = query.in('merchant_id', merchantIds);
    } else {
      // 子账号只查询自己的订单
      query = query.eq('merchant_id', merchantId);
    }

    const { data: orders, error } = await query;

    if (error) {
      throw new Error(`获取收款统计失败: ${error.message}`);
    }

    // 计算总金额
    const totalRevenue = orders?.reduce((sum, order) => sum + parseFloat(order.total_amount), 0) || 0;

    return {
      total_revenue: totalRevenue.toFixed(2),
      order_count: orders?.length || 0,
      orders: orders || [],
    };
  }

  // 获取订单列表
  async getOrders(merchantId: string, status?: string) {
    const client = getSupabaseClient();

    const { data: merchant } = await client
      .from('merchants')
      .select('account_type, parent_id')
      .eq('id', merchantId)
      .single();

    if (!merchant) {
      throw new Error('商家不存在');
    }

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

    // 如果是母账号，查询所有子账号的订单
    if (merchant.account_type === 'master') {
      const { data: subAccounts } = await client
        .from('merchants')
        .select('id')
        .eq('parent_id', merchantId);

      const merchantIds = [merchantId, ...(subAccounts || []).map(a => a.id)];
      query = query.in('merchant_id', merchantIds);
    } else {
      query = query.eq('merchant_id', merchantId);
    }

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`获取订单列表失败: ${error.message}`);
    }

    return data;
  }

  // 更新订单状态
  async updateOrderStatus(merchantId: string, orderId: string, status: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('orders')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', orderId)
      .select()
      .single();

    if (error) {
      throw new Error(`更新订单状态失败: ${error.message}`);
    }

    return data;
  }

  // 创建商品
  async createProduct(merchantId: string, productData: {
    name: string;
    price: number;
    stock: number;
    category?: string;
    description?: string;
    images?: string[];
    weight?: number;
  }) {
    const client = getSupabaseClient();

    const { data: merchant } = await client
      .from('merchants')
      .select('id')
      .eq('id', merchantId)
      .single();

    if (!merchant) {
      throw new Error('商家不存在');
    }

    const { data, error } = await client
      .from('products')
      .insert({
        name: productData.name,
        price: productData.price,
        stock: productData.stock,
        category: productData.category || '默认',
        description: productData.description || '',
        images: productData.images || [],
        weight: productData.weight || 0,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`创建商品失败: ${error.message}`);
    }

    return data;
  }

  // 更新商品详情
  async updateProduct(merchantId: string, productId: string, productData: {
    name?: string;
    price?: number;
    stock?: number;
    category?: string;
    description?: string;
    images?: string[];
    weight?: number;
  }) {
    const client = getSupabaseClient();

    const { data: merchant } = await client
      .from('merchants')
      .select('id')
      .eq('id', merchantId)
      .single();

    if (!merchant) {
      throw new Error('商家不存在');
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    };

    if (productData.name !== undefined) updateData.name = productData.name;
    if (productData.price !== undefined) updateData.price = productData.price;
    if (productData.stock !== undefined) updateData.stock = productData.stock;
    if (productData.category !== undefined) updateData.category = productData.category;
    if (productData.description !== undefined) updateData.description = productData.description;
    if (productData.images !== undefined) updateData.images = productData.images;
    if (productData.weight !== undefined) updateData.weight = productData.weight;

    const { data, error } = await client
      .from('products')
      .update(updateData)
      .eq('id', productId)
      .select()
      .single();

    if (error) {
      throw new Error(`更新商品失败: ${error.message}`);
    }

    return data;
  }

  // 删除商品
  async deleteProduct(merchantId: string, productId: string) {
    const client = getSupabaseClient();

    const { data: merchant } = await client
      .from('merchants')
      .select('id')
      .eq('id', merchantId)
      .single();

    if (!merchant) {
      throw new Error('商家不存在');
    }

    const { error } = await client
      .from('products')
      .delete()
      .eq('id', productId);

    if (error) {
      throw new Error(`删除商品失败: ${error.message}`);
    }

    return { success: true };
  }
}
