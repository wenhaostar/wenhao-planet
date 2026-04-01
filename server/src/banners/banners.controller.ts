import { Controller, Get, Post, Body } from '@nestjs/common';
import { BannersService } from './banners.service';

@Controller('banners')
export class BannersController {
  constructor(private readonly bannersService: BannersService) {}

  @Get()
  async getActiveBanners() {
    try {
      const data = await this.bannersService.getActiveBanners();
      return { code: 200, msg: '查询成功', data };
    } catch (error: any) {
      return { code: 500, msg: error.message };
    }
  }

  @Post()
  async createBanner(@Body() body: any) {
    try {
      const data = await this.bannersService.createBanner(body);
      return { code: 200, msg: '创建成功', data };
    } catch (error: any) {
      return { code: 500, msg: error.message };
    }
  }
}
