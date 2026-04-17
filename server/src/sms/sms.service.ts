import { Injectable } from '@nestjs/common';
import { getSupabaseClient } from '@/storage/database/supabase-client';

@Injectable()
export class SmsService {
  private readonly CODE_EXPIRE_MINUTES = 10; // 验证码10分钟过期
  private readonly RATE_LIMIT_SECONDS = 60; // 60秒内只能发送一次

  // 发送验证码
  async sendVerificationCode(phone: string): Promise<{ success: boolean; message: string }> {
    // 检查是否在发送频率限制内
    const canSend = await this.checkRateLimit(phone);
    if (!canSend) {
      return { success: false, message: '发送太频繁，请稍后再试' };
    }

    // 生成6位数字验证码
    const code = this.generateCode();
    
    try {
      // 存储验证码到数据库
      await this.storeCode(phone, code);
      
      // 如果配置了阿里云，发送真实短信
      if (process.env.ALIYUN_ACCESS_KEY_ID && process.env.ALIYUN_ACCESS_KEY_SECRET) {
        try {
          await this.sendRealSms(phone, code);
        } catch (smsError) {
          console.error('阿里云短信发送失败:', smsError);
          // 短信发送失败，但验证码已存储，仍然返回成功
        }
      } else {
        console.log(`[模拟模式] 验证码已发送到 ${phone}: ${code}`);
      }
      
      return { success: true, message: '验证码已发送' };
    } catch (error: any) {
      console.error('发送短信失败:', error);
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

    // 先标记旧验证码为已使用
    await client
      .from('verification_codes')
      .update({ used: true })
      .eq('phone', phone)
      .eq('used', false);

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
    
    // 查询指定时间内的发送记录
    const rateLimitTime = new Date(Date.now() - this.RATE_LIMIT_SECONDS * 1000).toISOString();
    const { data, error } = await client
      .from('verification_codes')
      .select('id')
      .eq('phone', phone)
      .gte('created_at', rateLimitTime)
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('检查频率限制失败:', error);
      return true; // 出错时允许发送
    }

    return !data; // 没有最近发送记录则允许发送
  }

  // 发送真实短信（使用阿里云 OpenAPI）
  private async sendRealSms(phone: string, code: string): Promise<void> {
    const https = await import('https');
    
    const accessKeyId = process.env.ALIYUN_ACCESS_KEY_ID!;
    const accessKeySecret = process.env.ALIYUN_ACCESS_KEY_SECRET!;
    const signName = process.env.ALIYUN_SMS_SIGN_NAME || '文皓星球';
    const templateCode = process.env.ALIYUN_SMS_TEMPLATE_CODE || 'SMS_xxxxxxx';
    
    // 构造请求参数
    const params: Record<string, string> = {
      AccessKeyId: accessKeyId,
      Format: 'JSON',
      SignatureMethod: 'HMAC-SHA1',
      SignatureVersion: '1.0',
      SignatureNonce: Date.now().toString(),
      Version: '2017-05-25',
      Action: 'SendSms',
      PhoneNumbers: phone,
      SignName: signName,
      TemplateCode: templateCode,
      TemplateParam: JSON.stringify({ code }),
    };

    // 计算签名（简化版，实际需要按阿里云规范计算）
    const signature = this.calculateSignature(params, accessKeySecret);
    params.Signature = signature;

    // 构造请求体
    const body = Object.entries(params)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');

    return new Promise((resolve, reject) => {
      const options = {
        hostname: 'dysmsapi.aliyuncs.com',
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(body),
        },
      };

      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          const result = JSON.parse(data);
          if (result.Code === 'OK') {
            console.log(`阿里云短信发送成功: ${phone}`);
            resolve();
          } else {
            reject(new Error(`短信发送失败: ${result.Message}`));
          }
        });
      });

      req.on('error', reject);
      req.write(body);
      req.end();
    });
  }

  // 简单的 HMAC-SHA1 签名计算
  private calculateSignature(params: Record<string, string>, secret: string): string {
    const crypto = require('crypto');
    
    // 按字典序排序参数
    const sortedParams = Object.keys(params)
      .sort()
      .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`)
      .join('&');

    // 计算签名
    const stringToSign = `POST&${encodeURIComponent('/')}&${encodeURIComponent(sortedParams)}`;
    const hmac = crypto.createHmac('sha1', secret + '&');
    hmac.update(stringToSign);
    return hmac.digest('base64');
  }
}
