import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { PointsService } from './points.service';

@Controller('points')
export class PointsController {
  constructor(private readonly pointsService: PointsService) {}

  @Get()
  async getUserPoints(@Query('user_id') userId: string) {
    try {
      const data = await this.pointsService.getUserPoints(userId);
      return { code: 200, msg: '查询成功', data };
    } catch (error: any) {
      return { code: 500, msg: error.message };
    }
  }

  @Post('check-in')
  async checkIn(@Body('user_id') userId: string) {
    try {
      const result = await this.pointsService.checkIn(userId);
      return { code: 200, ...result };
    } catch (error: any) {
      return { code: 500, msg: error.message };
    }
  }

  @Post('exchange')
  async exchangeCoupon(@Body() body: any) {
    const { user_id, points } = body;
    try {
      const result = await this.pointsService.exchangeCoupon(user_id, points);
      return { code: 200, ...result };
    } catch (error: any) {
      return { code: 500, msg: error.message };
    }
  }

  @Get('records')
  async getPointRecords(
    @Query('user_id') userId: string,
    @Query('limit') limit?: string
  ) {
    try {
      const data = await this.pointsService.getPointRecords(
        userId,
        limit ? parseInt(limit) : 20
      );
      return { code: 200, msg: '查询成功', data };
    } catch (error: any) {
      return { code: 500, msg: error.message };
    }
  }
}
