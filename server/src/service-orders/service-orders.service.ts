import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class ServiceOrdersService {
  async create(userId: string, type: string, name: string, phone: string, screenshotUrl: string, remark?: string) {
    const client = getSupabaseClient();
    
    // 生成订单号
    const orderNo = `SV${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
    
    // 计算费用
    let fee = '0.00';
    
    if (type === 'takeout') {
      // 外卖代取：检查今日免费次数
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayStartStr = todayStart.toISOString();
      
      const { data: todayOrders, error: countError } = await client
        .from('service_orders')
        .select('id')
        .eq('user_id', userId)
        .eq('type', 'takeout')
        .gte('created_at', todayStartStr);
      
      if (countError) {
        throw new Error(`查询今日订单失败: ${countError.message}`);
      }
      
      // 今日订单数小于2次，则免费；否则收费3元
      const todayCount = todayOrders?.length || 0;
      fee = todayCount < 2 ? '0.00' : '3.00';
    } else if (type === 'express') {
      // 代收发快递：统一2元一件
      fee = '2.00';
    }
    
    const { data, error } = await client
      .from('service_orders')
      .insert({
        order_no: orderNo,
        user_id: userId,
        type,
        name,
        phone,
        screenshot_url: screenshotUrl,
        fee,
        remark,
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      throw new Error(`创建服务订单失败: ${error.message}`);
    }

    // 返回额外信息：是否使用免费次数
    return {
      ...data,
      is_free: fee === '0.00'
    };
  }

  async findByUserId(userId: string, type?: string, status?: string) {
    const client = getSupabaseClient();
    
    let query = client
      .from('service_orders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (type) {
      query = query.eq('type', type);
    }
    
    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`查询服务订单失败: ${error.message}`);
    }

    return data;
  }

  async findOne(orderId: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('service_orders')
      .select('*')
      .eq('id', orderId)
      .maybeSingle();

    if (error) {
      throw new Error(`查询服务订单详情失败: ${error.message}`);
    }

    return data;
  }

  async updateStatus(orderId: string, status: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('service_orders')
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', orderId)
      .select()
      .single();

    if (error) {
      throw new Error(`更新服务订单状态失败: ${error.message}`);
    }

    return data;
  }

  async findAll(status?: string, type?: string) {
    const client = getSupabaseClient();
    
    let query = client
      .from('service_orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }
    
    if (type) {
      query = query.eq('type', type);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`查询服务订单列表失败: ${error.message}`);
    }

    return data;
  }
}
