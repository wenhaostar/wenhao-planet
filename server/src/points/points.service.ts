import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 会员等级配置
const LEVEL_CONFIG = [
  { level: 1, name: '普通会员', minPoints: 0, discount: 1.0 },
  { level: 2, name: '铜牌会员', minPoints: 100, discount: 0.98 },
  { level: 3, name: '银牌会员', minPoints: 500, discount: 0.95 },
  { level: 4, name: '金牌会员', minPoints: 2000, discount: 0.92 },
  { level: 5, name: '钻石会员', minPoints: 5000, discount: 0.88 },
];

@Injectable()
export class PointsService {
  // 获取用户积分信息
  async getUserPoints(userId: string) {
    const client = getSupabaseClient();
    
    let { data, error } = await client
      .from('user_points')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    // 如果不存在则创建
    if (!data) {
      const { data: newData, error: createError } = await client
        .from('user_points')
        .insert({ user_id: userId })
        .select()
        .single();
      
      if (createError) throw new Error(`创建积分记录失败: ${createError.message}`);
      data = newData;
    }

    // 计算会员等级
    const levelInfo = this.calculateLevel(data.total_points);
    
    return {
      ...data,
      levelInfo,
    };
  }

  // 计算会员等级
  calculateLevel(totalPoints: number) {
    for (let i = LEVEL_CONFIG.length - 1; i >= 0; i--) {
      if (totalPoints >= LEVEL_CONFIG[i].minPoints) {
        return LEVEL_CONFIG[i];
      }
    }
    return LEVEL_CONFIG[0];
  }

  // 签到
  async checkIn(userId: string) {
    const client = getSupabaseClient();
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();

    // 获取用户积分信息
    const { data: userPoint, error } = await client
      .from('user_points')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw new Error(`查询积分失败: ${error.message}`);

    // 检查今天是否已签到
    if (userPoint?.last_check_in) {
      const lastCheckIn = new Date(userPoint.last_check_in);
      const lastCheckInDate = new Date(lastCheckIn.getFullYear(), lastCheckIn.getMonth(), lastCheckIn.getDate()).toISOString();
      
      if (lastCheckInDate === today) {
        return { success: false, message: '今天已签到', points: 0 };
      }
    }

    // 计算连续签到天数和奖励积分
    let checkInDays = 1;
    let bonusPoints = 5; // 基础签到积分

    if (userPoint?.last_check_in) {
      const lastCheckIn = new Date(userPoint.last_check_in);
      const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      
      if (lastCheckIn.toDateString() === yesterday.toDateString()) {
        // 连续签到
        checkInDays = (userPoint.check_in_days || 0) + 1;
        // 连续签到奖励：每天额外+1积分，最高+10
        bonusPoints = 5 + Math.min(checkInDays - 1, 10);
      }
    }

    // 第7天额外奖励
    if (checkInDays % 7 === 0) {
      bonusPoints += 20;
    }

    // 更新积分
    const updateData = {
      points: (userPoint?.points || 0) + bonusPoints,
      total_points: (userPoint?.total_points || 0) + bonusPoints,
      check_in_days: checkInDays,
      last_check_in: now.toISOString(),
    };

    if (userPoint) {
      const { error: updateError } = await client
        .from('user_points')
        .update(updateData)
        .eq('user_id', userId);
      
      if (updateError) throw new Error(`签到失败: ${updateError.message}`);
    } else {
      const { error: insertError } = await client
        .from('user_points')
        .insert({ user_id: userId, ...updateData });
      
      if (insertError) throw new Error(`签到失败: ${insertError.message}`);
    }

    // 记录积分变动
    await client.from('point_records').insert({
      user_id: userId,
      type: 'check_in',
      points: bonusPoints,
      description: `签到奖励${checkInDays % 7 === 0 ? '（连续7天额外奖励）' : ''}`,
    });

    return {
      success: true,
      message: '签到成功',
      points: bonusPoints,
      check_in_days: checkInDays,
    };
  }

  // 购买获得积分（实付满100元得1积分）
  async addPurchasePoints(userId: string, orderId: string, amount: number) {
    const client = getSupabaseClient();
    const points = Math.floor(amount / 100); // 每100元得1积分

    if (points <= 0) {
      return { success: true, points: 0, message: '实付金额不足100元，不获得积分' };
    }

    const { data: userPoint } = await client
      .from('user_points')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (userPoint) {
      await client
        .from('user_points')
        .update({
          points: userPoint.points + points,
          total_points: userPoint.total_points + points,
        })
        .eq('user_id', userId);
    } else {
      await client
        .from('user_points')
        .insert({
          user_id: userId,
          points,
          total_points: points,
        });
    }

    await client.from('point_records').insert({
      user_id: userId,
      type: 'purchase',
      points,
      description: `购物获得积分（实付${amount.toFixed(2)}元）`,
      related_id: orderId,
    });

    return { success: true, points };
  }

  // 积分兑换优惠券（1积分=1元）
  async exchangeCoupon(userId: string, pointsToExchange: number) {
    const client = getSupabaseClient();

    const { data: userPoint, error } = await client
      .from('user_points')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error || !userPoint) {
      throw new Error('积分信息不存在');
    }

    if (userPoint.points < pointsToExchange) {
      throw new Error('积分不足');
    }

    // 计算兑换金额：1积分=1元
    const couponAmount = pointsToExchange;

    // 扣除积分
    await client
      .from('user_points')
      .update({
        points: userPoint.points - pointsToExchange,
      })
      .eq('user_id', userId);

    // 创建优惠券（无门槛）
    const expiredAt = new Date();
    expiredAt.setDate(expiredAt.getDate() + 30);

    await client.from('coupons').insert({
      user_id: userId,
      amount: couponAmount.toString(),
      type: 'no_threshold',
      min_amount: '0',
      status: 'available',
      source: 'points_exchange',
      expired_at: expiredAt.toISOString(),
    });

    // 记录积分变动
    await client.from('point_records').insert({
      user_id: userId,
      type: 'exchange',
      points: -pointsToExchange,
      description: `积分兑换${couponAmount}元优惠券`,
    });

    return {
      success: true,
      couponAmount,
      message: `成功兑换${couponAmount}元优惠券`,
    };
  }

  // 获取积分记录
  async getPointRecords(userId: string, limit: number = 20) {
    const client = getSupabaseClient();
    
    const { data, error } = await client
      .from('point_records')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(`查询积分记录失败: ${error.message}`);

    return data;
  }
}
