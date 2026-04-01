import { Controller, Get, Post, Body, Query, Param } from '@nestjs/common';
import { ReviewsService } from './reviews.service';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  async createReview(@Body() body: any) {
    try {
      const data = await this.reviewsService.createReview(body);
      return { code: 200, msg: '评价成功', data };
    } catch (error: any) {
      return { code: 500, msg: error.message };
    }
  }

  @Get()
  async getProductReviews(
    @Query('product_id') productId: string,
    @Query('limit') limit?: string
  ) {
    try {
      const data = await this.reviewsService.getProductReviews(
        productId,
        limit ? parseInt(limit) : 10
      );
      return { code: 200, msg: '查询成功', data };
    } catch (error: any) {
      return { code: 500, msg: error.message };
    }
  }

  @Get('rating')
  async getProductRating(@Query('product_id') productId: string) {
    try {
      const data = await this.reviewsService.getProductRating(productId);
      return { code: 200, msg: '查询成功', data };
    } catch (error: any) {
      return { code: 500, msg: error.message };
    }
  }

  @Post(':id/reply')
  async replyReview(@Param('id') reviewId: string, @Body('reply') reply: string) {
    try {
      const result = await this.reviewsService.replyReview(reviewId, reply);
      return { code: 200, ...result };
    } catch (error: any) {
      return { code: 500, msg: error.message };
    }
  }
}
