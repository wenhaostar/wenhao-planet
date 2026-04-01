import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { CouponService } from './coupon.service';

@Controller('coupons')
export class CouponController {
  constructor(private readonly couponService: CouponService) {}

  // 发放新用户优惠券
  @Post('new-user')
  async grantNewUserCoupon(@Body() body: { user_id: string }) {
    const data = await this.couponService.grantNewUserCoupon(body.user_id);
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }

  // 获取用户优惠券
  @Get()
  async getUserCoupons(@Query('user_id') userId: string) {
    const data = await this.couponService.getUserCoupons(userId);
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }

  // 获取优惠券详情
  @Get(':id')
  async getCoupon(@Param('id') id: string) {
    const data = await this.couponService.getCoupon(id);
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }

  // 使用优惠券
  @Post(':id/use')
  async useCoupon(
    @Param('id') id: string,
    @Body() body: { order_id: string }
  ) {
    const data = await this.couponService.useCoupon(id, body.order_id);
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }
}
