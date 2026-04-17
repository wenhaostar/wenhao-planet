import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { SmsService } from '@/sms/sms.service';

@Injectable()
export class UsersService {
  constructor(private readonly smsService: SmsService) {}

  // 发送验证码
  async sendSmsCode(phone: string) {
    return await this.smsService.sendVerificationCode(phone);
  }

  // 通过手机号登录
  async loginByPhone(phone: string, code: string) {
    const client = getSupabaseClient();

    // 验证验证码
    const verifyResult = await this.smsService.verifyCode(phone, code);
    if (!verifyResult.valid) {
      throw new Error(verifyResult.message);
    }

    // 查找或创建用户
    let { data: user, error } = await client
      .from('users')
      .select('*')
      .eq('phone', phone)
      .maybeSingle();

    if (!user) {
      // 创建新用户
      const result = await client
        .from('users')
        .insert({
          phone,
          is_logged_in: true,
        })
        .select()
        .single();

      if (result.error) {
        throw new Error(`创建用户失败: ${result.error.message}`);
      }
      user = result.data;

      // 发放新用户优惠券
      await this.grantNewUserCoupon(user.id);
    } else {
      // 更新登录状态
      await client
        .from('users')
        .update({ is_logged_in: true, updated_at: new Date().toISOString() })
        .eq('id', user.id);
    }

    return user;
  }

  // 通过微信登录
  async loginByWechat(code: string, nickname?: string, avatar?: string) {
    const client = getSupabaseClient();

    // 实际项目中需要通过 code 换取 openid
    // 这里简化处理，生成一个模拟 openid
    const openid = `wechat_${Date.now()}`;

    // 查找或创建用户
    let { data: user } = await client
      .from('users')
      .select('*')
      .eq('openid', openid)
      .maybeSingle();

    if (!user) {
      // 创建新用户
      const result = await client
        .from('users')
        .insert({
          openid,
          is_logged_in: true,
          nickname: nickname || '微信用户',
          avatar: avatar || '',
        })
        .select()
        .single();

      if (result.error) {
        throw new Error(`创建用户失败: ${result.error.message}`);
      }
      user = result.data;

      // 发放新用户优惠券
      await this.grantNewUserCoupon(user.id);
    } else {
      // 更新登录状态和用户信息
      const updateData: any = { 
        is_logged_in: true, 
        updated_at: new Date().toISOString() 
      };
      if (nickname) updateData.nickname = nickname;
      if (avatar) updateData.avatar = avatar;
      
      await client
        .from('users')
        .update(updateData)
        .eq('id', user.id);
      
      // 更新返回的user对象
      if (nickname) user.nickname = nickname;
      if (avatar) user.avatar = avatar;
    }

    return user;
  }

  // 自定义登录（昵称+头像）
  async loginCustom(nickname: string, avatar?: string) {
    const client = getSupabaseClient();

    // 生成唯一标识
    const deviceId = `custom_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // 查找或创建用户
    let { data: user } = await client
      .from('users')
      .select('*')
      .eq('openid', deviceId)
      .maybeSingle();

    if (!user) {
      // 创建新用户
      const result = await client
        .from('users')
        .insert({
          openid: deviceId,
          is_logged_in: true,
          nickname: nickname,
          avatar: avatar || '',
        })
        .select()
        .single();

      if (result.error) {
        throw new Error(`创建用户失败: ${result.error.message}`);
      }
      user = result.data;

      // 发放新用户优惠券
      await this.grantNewUserCoupon(user.id);
    } else {
      // 更新登录状态和用户信息
      const updateData: any = { 
        is_logged_in: true, 
        updated_at: new Date().toISOString(),
        nickname: nickname,
      };
      if (avatar) updateData.avatar = avatar;
      
      await client
        .from('users')
        .update(updateData)
        .eq('id', user.id);
      
      user.nickname = nickname;
      if (avatar) user.avatar = avatar;
    }

    return user;
  }

  // 发放新用户优惠券
  private async grantNewUserCoupon(userId: string) {
    const client = getSupabaseClient();

    await client.from('coupons').insert({
      user_id: userId,
      amount: '3',
      type: 'no_threshold',
      min_amount: '0',
      status: 'available',
      source: 'new_user',
      expired_at: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString(),
    });
  }

  // 获取用户信息
  async getUser(userId: string) {
    const client = getSupabaseClient();

    const { data, error } = await client
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      throw new Error(`获取用户信息失败: ${error.message}`);
    }

    return data;
  }

  // 更新用户信息
  async updateUser(userId: string, data: { nickname?: string; avatar?: string }) {
    const client = getSupabaseClient();

    const { data: user, error } = await client
      .from('users')
      .update({
        ...data,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      throw new Error(`更新用户信息失败: ${error.message}`);
    }

    return user;
  }

  // 发送验证码（模拟）
  async sendSmsCode(phone: string) {
    // 实际项目中需要调用短信服务
    // 这里只做记录，验证码固定为 123456
    console.log(`发送验证码到手机 ${phone}: 123456`);
    return { success: true, message: '验证码已发送' };
  }
}
