import { Controller, Get, Post, Put, Delete, Body, Query, Param } from '@nestjs/common';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  async findAll(
    @Query('page') page?: string,
    @Query('page_size') pageSize?: string,
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    const pageNum = parseInt(page || '1', 10);
    const pageSizeNum = parseInt(pageSize || '10', 10);
    const result = await this.productsService.findAll(pageNum, pageSizeNum, category, search);
    return {
      code: 200,
      msg: 'success',
      data: result.data,
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const product = await this.productsService.findOne(id);
    return {
      code: 200,
      msg: 'success',
      data: product,
    };
  }

  @Post()
  async create(@Body() productData: any) {
    const product = await this.productsService.create(productData);
    return {
      code: 200,
      msg: 'success',
      data: product,
    };
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() productData: any) {
    const product = await this.productsService.update(id, productData);
    return {
      code: 200,
      msg: 'success',
      data: product,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.productsService.remove(id);
    return {
      code: 200,
      msg: 'success',
    };
  }
}
