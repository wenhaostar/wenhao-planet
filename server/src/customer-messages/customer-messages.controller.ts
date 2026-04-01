import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { CustomerMessagesService } from './customer-messages.service';

@Controller('customer-messages')
export class CustomerMessagesController {
  constructor(private readonly customerMessagesService: CustomerMessagesService) {}

  @Post()
  async create(@Body() body: any) {
    const { user_id, type, content } = body;
    
    if (!user_id || !type || !content) {
      return {
        code: 400,
        msg: '缺少必要参数',
      };
    }

    try {
      const message = await this.customerMessagesService.create(
        user_id,
        type,
        content
      );

      return {
        code: 200,
        msg: '发送成功',
        data: message,
      };
    } catch (error: any) {
      return {
        code: 500,
        msg: error.message,
      };
    }
  }

  @Get()
  async findByUserId(
    @Query('user_id') userId: string,
    @Query('limit') limit?: string
  ) {
    try {
      const messages = await this.customerMessagesService.findByUserId(
        userId,
        limit ? parseInt(limit) : 50
      );

      return {
        code: 200,
        msg: '查询成功',
        data: messages,
      };
    } catch (error: any) {
      return {
        code: 500,
        msg: error.message,
      };
    }
  }

  @Post('mark-read')
  async markAsRead(@Body('user_id') userId: string) {
    try {
      await this.customerMessagesService.markAsRead(userId);

      return {
        code: 200,
        msg: '标记成功',
      };
    } catch (error: any) {
      return {
        code: 500,
        msg: error.message,
      };
    }
  }

  @Get('unread-count')
  async getUnreadCount(@Query('user_id') userId: string) {
    try {
      const count = await this.customerMessagesService.getUnreadCount(userId);

      return {
        code: 200,
        msg: '查询成功',
        data: { count },
      };
    } catch (error: any) {
      return {
        code: 500,
        msg: error.message,
      };
    }
  }

  @Get('all')
  async getAllUserMessages(@Query('limit') limit?: string) {
    try {
      const messages = await this.customerMessagesService.getAllUserMessages(
        limit ? parseInt(limit) : 100
      );

      return {
        code: 200,
        msg: '查询成功',
        data: messages,
      };
    } catch (error: any) {
      return {
        code: 500,
        msg: error.message,
      };
    }
  }
}
