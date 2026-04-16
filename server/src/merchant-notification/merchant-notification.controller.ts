import { Controller, Get, Post, Put, Delete, Query, Param, Body } from '@nestjs/common';
import { MerchantNotificationService } from './merchant-notification.service';

@Controller('merchant/notifications')
export class MerchantNotificationController {
  constructor(private readonly merchantNotificationService: MerchantNotificationService) {}

  // 获取通知列表
  @Get()
  async getNotifications(
    @Query('merchantId') merchantId: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    const data = await this.merchantNotificationService.getMerchantNotifications(
      merchantId,
      page ? parseInt(page) : 1,
      pageSize ? parseInt(pageSize) : 20
    );
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }

  // 获取未读数量
  @Get('unread-count')
  async getUnreadCount(@Query('merchantId') merchantId: string) {
    const count = await this.merchantNotificationService.getUnreadCount(merchantId);
    return {
      code: 200,
      msg: 'success',
      data: { count },
    };
  }

  // 标记为已读
  @Put(':id/read')
  async markAsRead(
    @Param('id') notificationId: string,
    @Body() body: { merchantId: string }
  ) {
    const data = await this.merchantNotificationService.markAsRead(
      notificationId,
      body.merchantId
    );
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }

  // 标记全部已读
  @Post('read-all')
  async markAllAsRead(@Body() body: { merchantId: string }) {
    const data = await this.merchantNotificationService.markAllAsRead(body.merchantId);
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }

  // 删除通知
  @Delete(':id')
  async deleteNotification(
    @Param('id') notificationId: string,
    @Query('merchantId') merchantId: string
  ) {
    const data = await this.merchantNotificationService.deleteNotification(
      notificationId,
      merchantId
    );
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }
}
