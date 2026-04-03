import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class BalanceService {
  // 获取用户余额
  async getBalance(userId: string) {
    const client = getSupabaseClient();

    let { data, error } = await client
      .from('user_balances')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    // 如果不存在，创建初始记录
    if (!data) {
      const result = await client
        .from('user_balances')
        .insert({
          user_id: userId,
          balance: '0',
          total_recharged: '0',
        })
        .select()
        .single();

      if (result.error) {
        throw new Error(`创建用户余额失败: ${result.error.message}`);
      }
      data = result.data;
    }

    if (error) {
      throw new Error(`查询用户余额失败: ${error.message}`);
    }

    return data;
  }

  // 创建充值记录
  async createRecharge(userId: string, amount: number) {
    const client = getSupabaseClient();

    // 创建充值记录
    const { data, error } = await client
      .from('recharge_records')
      .insert({
        user_id: userId,
        amount: amount.toString(),
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      throw new Error(`创建充值记录失败: ${error.message}`);
    }

    return data;
  }

  // 确认充值（商家确认）
  async confirmRecharge(rechargeId: string) {
    const client = getSupabaseClient();

    // 获取充值记录
    const { data: recharge, error: rechargeError } = await client
      .from('recharge_records')
      .select('*')
      .eq('id', rechargeId)
      .single();

    if (rechargeError || !recharge) {
      throw new Error('充值记录不存在');
    }

    if (recharge.status !== 'pending') {
      throw new Error('该充值记录已处理');
    }

    // 更新充值状态
    await client
      .from('recharge_records')
      .update({ status: 'paid', updated_at: new Date().toISOString() })
      .eq('id', rechargeId);

    // 更新用户余额
    const { data: balanceData, error: balanceError } = await client
      .from('user_balances')
      .select('*')
      .eq('user_id', recharge.user_id)
      .maybeSingle();

    if (balanceError) {
      throw new Error(`查询余额失败: ${balanceError.message}`);
    }

    if (!balanceData) {
      // 创建余额记录
      await client
        .from('user_balances')
        .insert({
          user_id: recharge.user_id,
          balance: recharge.amount,
          total_recharged: recharge.amount,
        });
    } else {
      // 更新余额
      const newBalance = parseFloat(balanceData.balance) + parseFloat(recharge.amount);
      const newTotalRecharged = parseFloat(balanceData.total_recharged) + parseFloat(recharge.amount);
      
      await client
        .from('user_balances')
        .update({
          balance: newBalance.toString(),
          total_recharged: newTotalRecharged.toString(),
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', recharge.user_id);
    }

    // 充值奖励：满50送2元代金券，满100送5元代金券
    const rechargeAmount = parseFloat(recharge.amount);
    if (rechargeAmount >= 100) {
      // 满100送5元无门槛代金券
      await client.from('coupons').insert({
        user_id: recharge.user_id,
        amount: '5',
        type: 'no_threshold',
        min_amount: '0',
        status: 'available',
        source: 'recharge',
        expired_at: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(), // 30天后过期
      });
    } else if (rechargeAmount >= 50) {
      // 满50送2元无门槛代金券
      await client.from('coupons').insert({
        user_id: recharge.user_id,
        amount: '2',
        type: 'no_threshold',
        min_amount: '0',
        status: 'available',
        source: 'recharge',
        expired_at: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(), // 30天后过期
      });
    }

    return { success: true, amount: recharge.amount };
  }

  // 获取充值记录
  async getRechargeRecords(userId: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('recharge_records')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`查询充值记录失败: ${error.message}`);
    }

    return data;
  }

  // 获取所有充值记录（商家用）
  async getAllRechargeRecords(status?: string) {
    const client = getSupabaseClient();

    let query = client
      .from('recharge_records')
      .select('*')
      .order('created_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`查询充值记录失败: ${error.message}`);
    }

    return data;
  }

  // 上传支付截图
  async uploadPaymentScreenshot(rechargeId: string, screenshotUrl: string) {
    const client = getSupabaseClient();

    const { error } = await client
      .from('recharge_records')
      .update({
        payment_screenshot: screenshotUrl,
        updated_at: new Date().toISOString(),
      })
      .eq('id', rechargeId);

    if (error) {
      throw new Error(`上传支付截图失败: ${error.message}`);
    }

    return { success: true };
  }
}
