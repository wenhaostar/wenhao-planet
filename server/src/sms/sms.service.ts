import { Injectable } from '@nestjs/common';
import Dysmsapi, * as DysmsapiTypes from '@alicloud/dysmsapi20170525';
import * as OpenApi from '@alicloud/openapi-client';
import * as Util from '@alicloud/tea-util';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// 验证码存储接口
interface VerificationCode {
  phone: string;
  code: string;
  expiresAt: Date;
  createdAt: Date;
}

@Injectable()
export class SmsService {
  private client: Dysmsapi;
  private readonly CODE_EXPIRE_MINUTES = 10; // 验证码10分钟过期

  constructor() {
    // 初始化阿里云短信客户端
    this.client = new Dysmsapi({
      accessKeyId: process.env.ALIYUN_ACCESS_KEY_ID || '',
      accessKeySecret: process.env.ALIYUN_ACCESS_KEY_SECRET || '',
      endpoint: 'dysmsapi.aliyuncs.com',
    });
  }

  // 发送验证码
  async sendVerificationCode(phone: string): Promise<{ success: boolean; message: string }> {
    // 检查是否在发送频率限制内（1分钟只能发送一次）
    const canSend = await this.checkRateLimit(phone);
    if (!canSend) {
      return { success: false, message: '发送太频繁，请稍后再试' };
    }

    // 生成6位数字验证码
    const code = this.generateCode();
    
    try {
      // 发送短信
      await this.sendSms(phone, code);
      
      // 存储验证码
      await this.storeCode(phone, code);
      
      console.log(`验证码已发送到 ${phone}: ${code}`);
      return { success: true, message: '验证码已发送' };
    } catch (error: any) {
      console.error('发送短信失败:', error);
      
      // 如果没有配置阿里云，使用模拟模式
      if (!process.env.ALIYUN_ACCESS_KEY_ID) {
        const mockCode = '123456';
        await this.storeCode(phone, mockCode);
        console.log(`[模拟模式] 验证码已发送到 ${phone}: ${mockCode}`);
        return { success: true, message: '验证码已发送（模拟模式）' };
      }
      
      return { success: false, message: '发送失败，请稍后再试' };
    }
  }

  // 验证验证码
  async verifyCode(phone: string, code: string): Promise<{ valid: boolean; message: string }> {
    const client = getSupabaseClient();
    
    // 查询最近的验证码记录
    const { data, error } = await client
      .from('verification_codes')
      .select('*')
      .eq('phone', phone)
      .eq('code', code)
      .eq('used', false)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return { valid: false, message: '验证码错误' };
    }

    // 检查是否过期
    const expiresAt = new Date(data.expires_at);
    if (expiresAt < new Date()) {
      return { valid: false, message: '验证码已过期' };
    }

    // 标记验证码已使用
    await client
      .from('verification_codes')
      .update({ used: true, used_at: new Date().toISOString() })
      .eq('id', data.id);

    return { valid: true, message: '验证成功' };
  }

  // 生成6位数字验证码
  private generateCode(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  // 存储验证码到数据库
  private async storeCode(phone: string, code: string): Promise<void> {
    const client = getSupabaseClient();
    const expiresAt = new Date(Date.now() + this.CODE_EXPIRE_MINUTES * 60 * 1000);

    // 先标记旧验证码为已过期
    await client
      .from('verification_codes')
      .update({ used: true })
      .eq('phone', phone);

    // 插入新验证码
    const { error } = await client
      .from('verification_codes')
      .insert({
        phone,
        code,
        expires_at: expiresAt.toISOString(),
        used: false,
      });

    if (error) {
      console.error('存储验证码失败:', error);
      throw new Error('存储验证码失败');
    }
  }

  // 检查发送频率限制
  private async checkRateLimit(phone: string): Promise<boolean> {
    const client = getSupabaseClient();
    
    // 查询1分钟内的发送记录
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000).toISOString();
    const { data, error } = await client
      .from('verification_codes')
      .select('id')
      .eq('phone', phone)
      .gte('created_at', oneMinuteAgo)
      .limit(1)
      .maybeSingle();

    return !data; // 没有最近发送记录则允许发送
  }

  // 调用阿里云短信API发送短信
  private async sendSms(phone: string, code: string): Promise<void> {
    if (!process.env.ALIYUN_ACCESS_KEY_ID) {
      throw new Error('未配置阿里云短信密钥');
    }

    const sendRequest = new DysmsapiTypes.SendSmsRequest({
      phoneNumbers: phone,
      signName: process.env.ALIYUN_SMS_SIGN_NAME || '米购',
      templateCode: process.env.ALIYUN_SMS_TEMPLATE_CODE || 'SMS_xxxxxxx',
      templateParam: JSON.stringify({ code }),
    });

    const runtime = new Util.RuntimeOptions({});
    
    const result = await this.client.sendSmsWithOptions(sendRequest, runtime);
    
    if (result.body?.code !== 'OK') {
      throw new Error(`短信发送失败: ${result.body?.message}`);
    }
  }
}
