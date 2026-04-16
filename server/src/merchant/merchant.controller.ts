import { Controller, Post, Get, Put, Delete, Body, Query, Param } from '@nestjs/common';
import { MerchantService } from './merchant.service';

@Controller('merchant')
export class MerchantController {
  constructor(private readonly merchantService: MerchantService) {}

  // 商家登录
  @Post('login')
  async login(@Body() body: { username: string; password: string }) {
    try {
      const data = await this.merchantService.login(body.username, body.password);
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 获取收款二维码
  @Get('payment-qrcode')
  async getPaymentQrCode(@Query('merchantId') merchantId: string) {
    try {
      const data = await this.merchantService.getPaymentQrCode(merchantId);
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 更新收款二维码
  @Put('payment-qrcode')
  async updatePaymentQrCode(
    @Body() body: { merchantId: string; qrCodeUrl: string }
  ) {
    try {
      const data = await this.merchantService.updatePaymentQrCode(
        body.merchantId,
        body.qrCodeUrl
      );
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 更新店铺设置
  @Put('settings')
  async updateSettings(
    @Body() body: { merchantId: string; name?: string; description?: string; phone?: string }
  ) {
    try {
      const data = await this.merchantService.updateSettings(
        body.merchantId,
        {
          name: body.name,
          description: body.description,
          phone: body.phone
        }
      );
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 创建子账号
  @Post('sub-account')
  async createSubAccount(
    @Body() body: { merchantId: string; username: string; password: string; name: string }
  ) {
    try {
      const data = await this.merchantService.createSubAccount(
        body.merchantId,
        body.username,
        body.password,
        body.name
      );
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 获取子账号列表
  @Get('sub-accounts')
  async getSubAccounts(@Query('merchantId') merchantId: string) {
    try {
      const data = await this.merchantService.getSubAccounts(merchantId);
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 删除子账号
  @Delete('sub-account/:id')
  async deleteSubAccount(
    @Param('id') subAccountId: string,
    @Query('merchantId') merchantId: string
  ) {
    try {
      const data = await this.merchantService.deleteSubAccount(merchantId, subAccountId);
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 获取商品列表
  @Get('products')
  async getProducts(@Query('merchantId') merchantId: string) {
    try {
      const data = await this.merchantService.getProducts(merchantId);
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 更新商品上下架状态
  @Put('products/:id/status')
  async updateProductStatus(
    @Param('id') productId: string,
    @Body() body: { merchantId: string; isActive: boolean }
  ) {
    try {
      const data = await this.merchantService.updateProductStatus(
        body.merchantId,
        productId,
        body.isActive
      );
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 获取当日收款统计
  @Get('revenue/daily')
  async getDailyRevenue(@Query('merchantId') merchantId: string) {
    try {
      const data = await this.merchantService.getDailyRevenue(merchantId);
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 创建商品
  @Post('products')
  async createProduct(
    @Body() body: {
      merchantId: string;
      name: string;
      price: number;
      stock: number;
      category?: string;
      description?: string;
      images?: string[];
      weight?: number;
    }
  ) {
    try {
      const data = await this.merchantService.createProduct(body.merchantId, {
        name: body.name,
        price: body.price,
        stock: body.stock,
        category: body.category,
        description: body.description,
        images: body.images,
        weight: body.weight,
      });
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 更新商品详情
  @Put('products/:id')
  async updateProduct(
    @Param('id') productId: string,
    @Body() body: {
      merchantId: string;
      name?: string;
      price?: number;
      stock?: number;
      category?: string;
      description?: string;
      images?: string[];
      weight?: number;
    }
  ) {
    try {
      const data = await this.merchantService.updateProduct(body.merchantId, productId, {
        name: body.name,
        price: body.price,
        stock: body.stock,
        category: body.category,
        description: body.description,
        images: body.images,
        weight: body.weight,
      });
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 删除商品
  @Delete('products/:id')
  async deleteProduct(
    @Param('id') productId: string,
    @Query('merchantId') merchantId: string
  ) {
    try {
      const data = await this.merchantService.deleteProduct(merchantId, productId);
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 获取订单列表
  @Get('orders')
  async getOrders(
    @Query('merchantId') merchantId: string,
    @Query('status') status?: string
  ) {
    try {
      const data = await this.merchantService.getOrders(merchantId, status);
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 更新订单状态
  @Put('orders/:id/status')
  async updateOrderStatus(
    @Param('id') orderId: string,
    @Body() body: { merchantId: string; status: string }
  ) {
    try {
      const data = await this.merchantService.updateOrderStatus(
        body.merchantId,
        orderId,
        body.status
      );
      return {
        code: 200,
        msg: 'success',
        data,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }
}
