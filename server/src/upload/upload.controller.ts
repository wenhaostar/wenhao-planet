import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFile,
  HttpCode,
  Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UploadService } from './upload.service';

@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Post('image')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('file'))
  async uploadImage(@UploadedFile() file: Express.Multer.File) {
    console.log('上传文件信息:', {
      originalname: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
      hasPath: !!file.path,
      hasBuffer: !!file.buffer,
    });

    const result = await this.uploadService.uploadFile(file);

    return {
      code: 200,
      msg: 'success',
      data: result,
    };
  }

  @Post('image-url')
  @HttpCode(200)
  async uploadFromUrl(@Body() body: { url: string }) {
    const result = await this.uploadService.uploadImageFromUrl(body.url);

    return {
      code: 200,
      msg: 'success',
      data: result,
    };
  }
}
