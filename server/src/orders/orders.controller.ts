import { Controller, Get, Post, Put, Body, Query, Param } from '@nestjs/common';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  async findAll(
    @Query('user_id') userId: string,
    @Query('page') page?: string,
    @Query('page_size') pageSize?: string,
  ) {
    const pageNum = parseInt(page || '1', 10);
    const pageSizeNum = parseInt(pageSize || '10', 10);
    const result = await this.ordersService.findAll(userId, pageNum, pageSizeNum);
    return {
      code: 200,
      msg: 'success',
      data: result.data,
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const order = await this.ordersService.findOne(id);
    return {
      code: 200,
      msg: 'success',
      data: order,
    };
  }

  @Post()
  async create(@Body() orderData: any) {
    const result = await this.ordersService.create(orderData);
    return {
      code: 200,
      msg: 'success',
      data: result,
    };
  }

  @Get(':id/status')
  async getStatus(@Param('id') id: string) {
    const order = await this.ordersService.getStatus(id);
    return {
      code: 200,
      msg: 'success',
      data: order,
    };
  }

  @Put(':id/status')
  async updateStatus(@Param('id') id: string, @Body() body: any) {
    const order = await this.ordersService.updateStatus(id, body.status);
    return {
      code: 200,
      msg: 'success',
      data: order,
    };
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    try {
      const order = await this.ordersService.update(id, body);
      return {
        code: 200,
        msg: 'success',
        data: order,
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
