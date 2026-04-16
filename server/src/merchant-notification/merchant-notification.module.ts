import { Module } from '@nestjs/common';
import { MerchantNotificationController } from './merchant-notification.controller';
import { MerchantNotificationService } from './merchant-notification.service';

@Module({
  controllers: [MerchantNotificationController],
  providers: [MerchantNotificationService],
  exports: [MerchantNotificationService],
})
export class MerchantNotificationModule {}
