import { Controller, Get, Post, Put, Body, Query, Param } from '@nestjs/common';
import { MerchantService } from './merchant.service';

@Controller('merchant')
export class MerchantController {
  constructor(private readonly merchantService: MerchantService) {}

  @Post('login')
  async login(@Body() body: any) {
    const result = await this.merchantService.login(body.username, body.password);
    return {
      code: 200,
      msg: 'success',
      data: result,
    };
  }

  @Get('payment-qr')
  async getPaymentQrCode() {
    const result = await this.merchantService.getPaymentQrCode();
    return {
      code: 200,
      msg: 'success',
      data: result,
    };
  }

  @Get('orders')
  async getOrders(@Query('status') status?: string) {
    const orders = await this.merchantService.getOrders(status);
    return {
      code: 200,
      msg: 'success',
      data: orders,
    };
  }

  @Put('orders/:id/confirm-payment')
  async confirmPayment(@Param('id') id: string) {
    const order = await this.merchantService.confirmPayment(id);
    return {
      code: 200,
      msg: 'success',
      data: order,
    };
  }

  @Put('orders/:id/mark-shipped')
  async markShipped(@Param('id') id: string) {
    const order = await this.merchantService.markShipped(id);
    return {
      code: 200,
      msg: 'success',
      data: order,
    };
  }
}
