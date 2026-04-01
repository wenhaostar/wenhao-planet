import { Module } from '@nestjs/common';
import { CustomerMessagesController } from './customer-messages.controller';
import { CustomerMessagesService } from './customer-messages.service';

@Module({
  controllers: [CustomerMessagesController],
  providers: [CustomerMessagesService],
  exports: [CustomerMessagesService],
})
export class CustomerMessagesModule {}
