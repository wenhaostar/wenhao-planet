import { Controller, Get, Post, Body, Query, Param, Put } from '@nestjs/common';
import { SuggestionsService } from './suggestions.service';

@Controller('suggestions')
export class SuggestionsController {
  constructor(private readonly suggestionsService: SuggestionsService) {}

  @Post()
  async create(@Body() body: { user_id: string; content: string; contact?: string }) {
    if (!body.user_id || !body.content) {
      return {
        code: 400,
        msg: '缺少必要参数',
      };
    }

    try {
      const suggestion = await this.suggestionsService.create(
        body.user_id,
        body.content,
        body.contact
      );

      return {
        code: 200,
        msg: '提交成功',
        data: { id: suggestion.id },
      };
    } catch (error: any) {
      return {
        code: 500,
        msg: error.message,
      };
    }
  }

  @Get()
  async findByUserId(@Query('user_id') userId: string) {
    try {
      const suggestions = await this.suggestionsService.findByUserId(userId);
      return {
        code: 200,
        msg: '查询成功',
        data: suggestions,
      };
    } catch (error: any) {
      return {
        code: 500,
        msg: error.message,
      };
    }
  }

  @Get('all')
  async findAll(@Query('status') status?: string) {
    try {
      const suggestions = await this.suggestionsService.findAll(status);
      return {
        code: 200,
        msg: '查询成功',
        data: suggestions,
      };
    } catch (error: any) {
      return {
        code: 500,
        msg: error.message,
      };
    }
  }

  @Put(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() body: { status: string; admin_reply?: string }
  ) {
    try {
      const suggestion = await this.suggestionsService.updateStatus(
        id,
        body.status,
        body.admin_reply
      );
      return {
        code: 200,
        msg: '更新成功',
        data: suggestion,
      };
    } catch (error: any) {
      return {
        code: 500,
        msg: error.message,
      };
    }
  }

  @Put(':id/reward')
  async giveReward(@Param('id') id: string) {
    try {
      const result = await this.suggestionsService.giveReward(id);
      return {
        code: 200,
        msg: '奖励已发放',
        data: result,
      };
    } catch (error: any) {
      return {
        code: 500,
        msg: error.message,
      };
    }
  }
}
