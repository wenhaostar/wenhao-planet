import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class NotificationsService {
  // 创建通知
  async createNotification(data: {
    user_id: string;
    title: string;
    content: string;
    type: string;
    related_id?: string;
  }) {
    const client = getSupabaseClient();

    const { data: notification, error } = await client
      .from('notifications')
      .insert(data)
      .select()
      .single();

    if (error) {
      console.error('创建通知失败:', error);
    }

    return notification;
  }

  // 获取用户通知列表
  async getUserNotifications(userId: string, page: number = 1, pageSize: number = 20) {
    const client = getSupabaseClient();
    const offset = (page - 1) * pageSize;

    const { data, error, count } = await client
      .from('notifications')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(`获取通知列表失败: ${error.message}`);
    }

    return { data, total: count, page, pageSize };
  }

  // 获取未读通知数量
  async getUnreadCount(userId: string) {
    const client = getSupabaseClient();

    const { count, error } = await client
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) {
      throw new Error(`获取未读数量失败: ${error.message}`);
    }

    return count || 0;
  }

  // 标记通知为已读
  async markAsRead(notificationId: string, userId: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw new Error(`标记已读失败: ${error.message}`);
    }

    return data;
  }

  // 标记所有通知为已读
  async markAllAsRead(userId: string) {
    const client = getSupabaseClient();

    const { error } = await client
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) {
      throw new Error(`标记全部已读失败: ${error.message}`);
    }

    return { success: true };
  }

  // 删除通知
  async deleteNotification(notificationId: string, userId: string) {
    const client = getSupabaseClient();

    const { error } = await client
      .from('notifications')
      .delete()
      .eq('id', notificationId)
      .eq('user_id', userId);

    if (error) {
      throw new Error(`删除通知失败: ${error.message}`);
    }

    return { success: true };
  }
}
