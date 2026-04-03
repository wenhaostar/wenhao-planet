import { Controller, Get, Post, Put, Body, Query, Param } from '@nestjs/common';
import { BalanceService } from './balance.service';

@Controller('balance')
export class BalanceController {
  constructor(private readonly balanceService: BalanceService) {}

  // 获取用户余额
  @Get()
  async getBalance(@Query('user_id') userId: string) {
    const data = await this.balanceService.getBalance(userId);
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }

  // 创建充值记录
  @Post('recharge')
  async createRecharge(@Body() body: { user_id: string; amount: number }) {
    // 验证充值金额必须大于0
    if (body.amount <= 0) {
      return {
        code: 400,
        msg: '充值金额必须大于0',
        data: null,
      };
    }

    const data = await this.balanceService.createRecharge(body.user_id, body.amount);
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }

  // 获取充值记录
  @Get('recharge/records')
  async getRechargeRecords(@Query('user_id') userId: string) {
    const data = await this.balanceService.getRechargeRecords(userId);
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }

  // 上传支付截图
  @Put('recharge/:id/screenshot')
  async uploadScreenshot(
    @Param('id') id: string,
    @Body() body: { screenshot_url: string }
  ) {
    const data = await this.balanceService.uploadPaymentScreenshot(id, body.screenshot_url);
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }

  // 获取所有充值记录（商家用）
  @Get('recharge/all')
  async getAllRechargeRecords(@Query('status') status?: string) {
    const data = await this.balanceService.getAllRechargeRecords(status);
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }

  // 确认充值（商家用）
  @Put('recharge/:id/confirm')
  async confirmRecharge(@Param('id') id: string) {
    const data = await this.balanceService.confirmRecharge(id);
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }
}
