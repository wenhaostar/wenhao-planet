import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class CouponService {
  // 发放新用户优惠券（3元无门槛）
  async grantNewUserCoupon(userId: string) {
    const client = getSupabaseClient();

    // 检查是否已经发过新用户优惠券
    const { data: existingCoupon } = await client
      .from('coupons')
      .select('*')
      .eq('user_id', userId)
      .eq('source', 'new_user')
      .maybeSingle();

    if (existingCoupon) {
      return existingCoupon; // 已经发过了
    }

    // 发放3元无门槛优惠券
    const { data, error } = await client
      .from('coupons')
      .insert({
        user_id: userId,
        amount: '3',
        type: 'no_threshold',
        min_amount: '0',
        status: 'available',
        source: 'new_user',
        expired_at: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(), // 1年后过期
      })
      .select()
      .single();

    if (error) {
      throw new Error(`发放新用户优惠券失败: ${error.message}`);
    }

    return data;
  }

  // 获取用户可用优惠券
  async getUserCoupons(userId: string, status?: string) {
    const client = getSupabaseClient();

    let query = client
      .from('coupons')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    } else {
      // 默认查询可用优惠券
      query = query.eq('status', 'available');
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`查询优惠券失败: ${error.message}`);
    }

    // 过滤掉已过期的优惠券
    const now = new Date();
    const validCoupons = (data || []).filter(coupon => {
      if (coupon.expired_at && new Date(coupon.expired_at) < now) {
        return false;
      }
      return true;
    });

    // 标记过期的优惠券
    const expiredCoupons = (data || []).filter(coupon => {
      return coupon.expired_at && new Date(coupon.expired_at) < now && coupon.status === 'available';
    });

    // 批量更新过期状态
    if (expiredCoupons.length > 0) {
      const expiredIds = expiredCoupons.map(c => c.id);
      await client
        .from('coupons')
        .update({ status: 'expired' })
        .in('id', expiredIds);
    }

    return validCoupons;
  }

  // 使用优惠券
  async useCoupon(couponId: string, orderId: string) {
    const client = getSupabaseClient();

    const { error } = await client
      .from('coupons')
      .update({
        status: 'used',
        order_id: orderId,
        used_at: new Date().toISOString(),
      })
      .eq('id', couponId);

    if (error) {
      throw new Error(`使用优惠券失败: ${error.message}`);
    }

    return { success: true };
  }

  // 获取优惠券详情
  async getCoupon(couponId: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('coupons')
      .select('*')
      .eq('id', couponId)
      .single();

    if (error) {
      throw new Error(`查询优惠券失败: ${error.message}`);
    }

    return data;
  }
}
