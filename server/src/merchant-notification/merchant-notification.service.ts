import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class MerchantNotificationService {
  // 获取商家通知列表
  async getMerchantNotifications(merchantId: string, page = 1, pageSize = 20) {
    const client = getSupabaseClient();
    const offset = (page - 1) * pageSize;

    const { data, error } = await client
      .from('merchant_notifications')
      .select('*')
      .eq('merchant_id', merchantId)
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(`获取通知列表失败: ${error.message}`);
    }

    // 获取总数
    const { count } = await client
      .from('merchant_notifications')
      .select('*', { count: 'exact', head: true })
      .eq('merchant_id', merchantId);

    return {
      data: data || [],
      total: count || 0,
      page,
      pageSize,
    };
  }

  // 获取未读数量
  async getUnreadCount(merchantId: string): Promise<number> {
    const client = getSupabaseClient();

    const { count, error } = await client
      .from('merchant_notifications')
      .select('*', { count: 'exact', head: true })
      .eq('merchant_id', merchantId)
      .eq('is_read', false);

    if (error) {
      throw new Error(`获取未读数量失败: ${error.message}`);
    }

    return count || 0;
  }

  // 标记为已读
  async markAsRead(notificationId: string, merchantId: string) {
    const client = getSupabaseClient();

    // 验证通知属于该商家
    const { data: notification } = await client
      .from('merchant_notifications')
      .select('merchant_id')
      .eq('id', notificationId)
      .single();

    if (!notification || notification.merchant_id !== merchantId) {
      throw new Error('通知不存在');
    }

    const { error } = await client
      .from('merchant_notifications')
      .update({ is_read: true })
      .eq('id', notificationId);

    if (error) {
      throw new Error(`标记已读失败: ${error.message}`);
    }

    return { success: true };
  }

  // 标记全部已读
  async markAllAsRead(merchantId: string) {
    const client = getSupabaseClient();

    const { error } = await client
      .from('merchant_notifications')
      .update({ is_read: true })
      .eq('merchant_id', merchantId)
      .eq('is_read', false);

    if (error) {
      throw new Error(`标记全部已读失败: ${error.message}`);
    }

    return { success: true };
  }

  // 删除通知
  async deleteNotification(notificationId: string, merchantId: string) {
    const client = getSupabaseClient();

    // 验证通知属于该商家
    const { data: notification } = await client
      .from('merchant_notifications')
      .select('merchant_id')
      .eq('id', notificationId)
      .single();

    if (!notification || notification.merchant_id !== merchantId) {
      throw new Error('通知不存在');
    }

    const { error } = await client
      .from('merchant_notifications')
      .delete()
      .eq('id', notificationId);

    if (error) {
      throw new Error(`删除通知失败: ${error.message}`);
    }

    return { success: true };
  }

  // 发送通知给商家（内部调用）
  async sendNotification(merchantId: string, title: string, content: string, type: string, relatedId?: string) {
    const client = getSupabaseClient();

    const { error } = await client
      .from('merchant_notifications')
      .insert({
        merchant_id: merchantId,
        title,
        content,
        type,
        related_id: relatedId,
      });

    if (error) {
      console.error('发送商家通知失败:', error);
    }
  }
}
