import { Controller, Get, Post, Delete, Body, Query, Param } from '@nestjs/common';
import { FavoritesService } from './favorites.service';

@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  @Post()
  async addFavorite(@Body() body: any) {
    const { user_id, product_id } = body;
    try {
      const result = await this.favoritesService.addFavorite(user_id, product_id);
      return { code: 200, ...result };
    } catch (error: any) {
      return { code: 500, msg: error.message };
    }
  }

  @Delete()
  async removeFavorite(@Body() body: any) {
    const { user_id, product_id } = body;
    try {
      const result = await this.favoritesService.removeFavorite(user_id, product_id);
      return { code: 200, ...result };
    } catch (error: any) {
      return { code: 500, msg: error.message };
    }
  }

  @Get()
  async getUserFavorites(@Query('user_id') userId: string) {
    try {
      const data = await this.favoritesService.getUserFavorites(userId);
      return { code: 200, msg: '查询成功', data };
    } catch (error: any) {
      return { code: 500, msg: error.message };
    }
  }

  @Get('check')
  async checkFavorite(
    @Query('user_id') userId: string,
    @Query('product_id') productId: string
  ) {
    try {
      const data = await this.favoritesService.checkFavorite(userId, productId);
      return { code: 200, msg: '查询成功', data };
    } catch (error: any) {
      return { code: 500, msg: error.message };
    }
  }
}
