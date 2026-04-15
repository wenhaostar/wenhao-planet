import { Controller, Post, Get, Put, Body, Query, Param } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // 发送验证码
  @Post('send-code')
  async sendSmsCode(@Body() body: { phone: string }) {
    const data = await this.usersService.sendSmsCode(body.phone);
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }

  // 手机号登录
  @Post('login/phone')
  async loginByPhone(@Body() body: { phone: string; code: string }) {
    try {
      const user = await this.usersService.loginByPhone(body.phone, body.code);
      return {
        code: 200,
        msg: 'success',
        data: user,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 自定义登录（昵称+头像）
  @Post('login/custom')
  async loginCustom(@Body() body: { nickname: string; avatar?: string }) {
    try {
      const user = await this.usersService.loginCustom(body.nickname, body.avatar);
      return {
        code: 200,
        msg: 'success',
        data: user,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 微信登录
  @Post('login/wechat')
  async loginByWechat(@Body() body: { code: string; nickname?: string; avatar?: string }) {
    try {
      const user = await this.usersService.loginByWechat(
        body.code,
        body.nickname,
        body.avatar
      );
      return {
        code: 200,
        msg: 'success',
        data: user,
      };
    } catch (error: any) {
      return {
        code: 400,
        msg: error.message,
        data: null,
      };
    }
  }

  // 获取用户信息
  @Get(':id')
  async getUser(@Param('id') id: string) {
    const data = await this.usersService.getUser(id);
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }

  // 更新用户信息
  @Put(':id')
  async updateUser(
    @Param('id') id: string,
    @Body() body: { nickname?: string; avatar?: string }
  ) {
    const data = await this.usersService.updateUser(id, body);
    return {
      code: 200,
      msg: 'success',
      data,
    };
  }
}
