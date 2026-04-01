import { Controller, Get, Post, Put, Delete, Body, Query, Param } from '@nestjs/common';
import { AddressesService } from './addresses.service';

@Controller('addresses')
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) {}

  @Get()
  async findAll(@Query('user_id') userId: string) {
    const addresses = await this.addressesService.findAll(userId);
    return {
      code: 200,
      msg: 'success',
      data: addresses,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const address = await this.addressesService.findOne(id);
    return {
      code: 200,
      msg: 'success',
      data: address,
    };
  }

  @Post()
  async create(@Body() addressData: any) {
    const address = await this.addressesService.create(addressData);
    return {
      code: 200,
      msg: 'success',
      data: address,
    };
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() addressData: any) {
    const address = await this.addressesService.update(id, addressData);
    return {
      code: 200,
      msg: 'success',
      data: address,
    };
  }

  @Put(':id/default')
  async setDefault(@Param('id') id: string, @Body() body: any) {
    const address = await this.addressesService.setDefault(id, body.user_id);
    return {
      code: 200,
      msg: 'success',
      data: address,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.addressesService.remove(id);
    return {
      code: 200,
      msg: 'success',
    };
  }
}
