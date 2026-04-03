import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class SuggestionsService {
  async create(userId: string, content: string, contact?: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('suggestions')
      .insert({
        user_id: userId,
        content,
        contact,
        status: 'pending',
        reward_given: false,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`提交意见失败: ${error.message}`);
    }

    return data;
  }

  async findByUserId(userId: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('suggestions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`查询意见失败: ${error.message}`);
    }

    return data;
  }

  async findAll(status?: string) {
    const client = getSupabaseClient();

    let query = client
      .from('suggestions')
      .select('*')
      .order('created_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`查询意见列表失败: ${error.message}`);
    }

    return data;
  }

  async updateStatus(id: string, status: string, adminReply?: string) {
    const client = getSupabaseClient();

    const updateData: any = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (adminReply) {
      updateData.admin_reply = adminReply;
    }

    const { data, error } = await client
      .from('suggestions')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      throw new Error(`更新意见状态失败: ${error.message}`);
    }

    return data;
  }

  async giveReward(id: string) {
    const client = getSupabaseClient();

    // 获取意见记录
    const { data: suggestion, error: suggestionError } = await client
      .from('suggestions')
      .select('*')
      .eq('id', id)
      .single();

    if (suggestionError || !suggestion) {
      throw new Error('意见记录不存在');
    }

    if (suggestion.reward_given) {
      throw new Error('奖励已发放');
    }

    // 发放2元无门槛代金券
    const { error: couponError } = await client.from('coupons').insert({
      user_id: suggestion.user_id,
      amount: '2',
      type: 'no_threshold',
      min_amount: '0',
      status: 'available',
      source: 'suggestion',
      expired_at: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
    });

    if (couponError) {
      throw new Error(`发放代金券失败: ${couponError.message}`);
    }

    // 更新意见状态
    const { error: updateError } = await client
      .from('suggestions')
      .update({
        reward_given: true,
        status: 'adopted',
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (updateError) {
      throw new Error(`更新意见状态失败: ${updateError.message}`);
    }

    return { success: true };
  }
}
