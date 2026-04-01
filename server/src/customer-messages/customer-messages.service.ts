import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class CustomerMessagesService {
  async create(userId: string, type: string, content: string) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('customer_messages')
      .insert({
        user_id: userId,
        type,
        content,
        is_read: false,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`创建客服消息失败: ${error.message}`);
    }

    return data;
  }

  async findByUserId(userId: string, limit: number = 50) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('customer_messages')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) {
      throw new Error(`查询客服消息失败: ${error.message}`);
    }

    return data;
  }

  async markAsRead(userId: string) {
    const client = getSupabaseClient();
    
    const { error } = await client
      .from('customer_messages')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('type', 'service')
      .eq('is_read', false);

    if (error) {
      throw new Error(`标记消息已读失败: ${error.message}`);
    }

    return { success: true };
  }

  async getUnreadCount(userId: string) {
    const client = getSupabaseClient();
    
    const { count, error } = await client
      .from('customer_messages')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('type', 'service')
      .eq('is_read', false);

    if (error) {
      throw new Error(`获取未读消息数量失败: ${error.message}`);
    }

    return count || 0;
  }

  // 商家端获取所有用户消息
  async getAllUserMessages(limit: number = 100) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('customer_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`查询所有客服消息失败: ${error.message}`);
    }

    return data;
  }
}
