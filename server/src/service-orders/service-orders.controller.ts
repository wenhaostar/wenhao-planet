import { Controller, Get, Post, Body, Query, Param, Put } from '@nestjs/common';
import { ServiceOrdersService } from './service-orders.service';

@Controller('service-orders')
export class ServiceOrdersController {
  constructor(private readonly serviceOrdersService: ServiceOrdersService) {}

  @Post()
  async create(@Body() body: any) {
    const { user_id, type, name, phone, screenshot_url, remark } = body;
    
    if (!user_id || !type || !name || !phone || !screenshot_url) {
      return {
        code: 400,
        msg: '缺少必要参数',
      };
    }

    try {
      const order = await this.serviceOrdersService.create(
        user_id,
        type,
        name,
        phone,
        screenshot_url,
        remark
      );

      return {
        code: 200,
        msg: '创建成功',
        data: { order_id: order.id, order_no: order.order_no },
      };
    } catch (error: any) {
      return {
        code: 500,
        msg: error.message,
      };
    }
  }

  @Get()
  async findAll(
    @Query('user_id') userId?: string,
    @Query('type') type?: string,
    @Query('status') status?: string
  ) {
    try {
      let orders;
      if (userId) {
        orders = await this.serviceOrdersService.findByUserId(userId, type, status);
      } else {
        orders = await this.serviceOrdersService.findAll(status, type);
      }

      return {
        code: 200,
        msg: '查询成功',
        data: orders,
      };
    } catch (error: any) {
      return {
        code: 500,
        msg: error.message,
      };
    }
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    try {
      const order = await this.serviceOrdersService.findOne(id);

      return {
        code: 200,
        msg: '查询成功',
        data: order,
      };
    } catch (error: any) {
      return {
        code: 500,
        msg: error.message,
      };
    }
  }

  @Put(':id/status')
  async updateStatus(@Param('id') id: string, @Body('status') status: string) {
    try {
      const order = await this.serviceOrdersService.updateStatus(id, status);

      return {
        code: 200,
        msg: '更新成功',
        data: order,
      };
    } catch (error: any) {
      return {
        code: 500,
        msg: error.message,
      };
    }
  }
}
