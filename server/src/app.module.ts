import { Module } from '@nestjs/common';
import { AppController } from '@/app.controller';
import { AppService } from '@/app.service';
import { ProductsModule } from './products/products.module';
import { OrdersModule } from './orders/orders.module';
import { AddressesModule } from './addresses/addresses.module';
import { MerchantModule } from './merchant/merchant.module';
import { UploadModule } from './upload/upload.module';

@Module({
  imports: [ProductsModule, OrdersModule, AddressesModule, MerchantModule, UploadModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
