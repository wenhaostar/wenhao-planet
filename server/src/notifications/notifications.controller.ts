import { Controller, Get, Post, Put, Delete, Query, Param, Body } from '@nestjs/common';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  // 获取通知列表
  @Get()
  async getNotifications(
    @Query('user_id') userId: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string
  ) {
    const data = await this.notificationsService.getUserNotifications(
      userId,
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
  async getUnreadCount(@Query('user_id') userId: string) {
    const count = await this.notificationsService.getUnreadCount(userId);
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
    @Body() body: { user_id: string }
  ) {
    const data = await this.notificationsService.markAsRead(
      notificationId,
      body.user_id
    );
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }

  // 标记全部已读
  @Post('read-all')
  async markAllAsRead(@Body() body: { user_id: string }) {
    const data = await this.notificationsService.markAllAsRead(body.user_id);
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
    @Query('user_id') userId: string
  ) {
    const data = await this.notificationsService.deleteNotification(
      notificationId,
      userId
    );
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }
}
