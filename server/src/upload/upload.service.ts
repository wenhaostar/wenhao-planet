import { Injectable } from '@nestjs/common';
import { S3Storage } from 'coze-coding-dev-sdk';

@Injectable()
export class UploadService {
  private storage: S3Storage;

  constructor() {
    this.storage = new S3Storage({
      endpointUrl: process.env.COZE_BUCKET_ENDPOINT_URL,
      accessKey: '',
      secretKey: '',
      bucketName: process.env.COZE_BUCKET_NAME,
      region: 'cn-beijing',
    });
  }

  async uploadFile(file: Express.Multer.File) {
    // 获取文件内容（支持小程序 file.path 和 H5 file.buffer）
    let content: Buffer;
    if (file.path) {
      const fs = await import('fs/promises');
      content = await fs.readFile(file.path);
    } else if (file.buffer) {
      content = file.buffer;
    } else {
      throw new Error('无法获取文件内容');
    }

    // 上传到对象存储
    const fileKey = await this.storage.uploadFile({
      fileContent: content,
      fileName: `uploads/${Date.now()}_${file.originalname}`,
      contentType: file.mimetype || 'application/octet-stream',
    });

    // 生成可访问的 URL（有效期 7 天）
    const url = await this.storage.generatePresignedUrl({
      key: fileKey,
      expireTime: 7 * 24 * 3600, // 7 天
    });

    return {
      key: fileKey,
      url,
    };
  }

  async uploadImageFromUrl(url: string) {
    // 从 URL 下载并上传
    const fileKey = await this.storage.uploadFromUrl({
      url,
      timeout: 30000,
    });

    // 生成可访问的 URL
    const publicUrl = await this.storage.generatePresignedUrl({
      key: fileKey,
      expireTime: 7 * 24 * 3600,
    });

    return {
      key: fileKey,
      url: publicUrl,
    };
  }
}
