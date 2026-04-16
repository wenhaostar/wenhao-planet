import { Module } from '@nestjs/common';
import { AppController } from '@/app.controller';
import { AppService } from '@/app.service';
import { UsersModule } from './users/users.module';
import { ProductsModule } from './products/products.module';
import { OrdersModule } from './orders/orders.module';
import { AddressesModule } from './addresses/addresses.module';
import { MerchantModule } from './merchant/merchant.module';
import { MerchantNotificationModule } from './merchant-notification/merchant-notification.module';
import { UploadModule } from './upload/upload.module';
import { BalanceModule } from './balance/balance.module';
import { CouponModule } from './coupon/coupon.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ServiceOrdersModule } from './service-orders/service-orders.module';
import { CustomerMessagesModule } from './customer-messages/customer-messages.module';
import { PointsModule } from './points/points.module';
import { FavoritesModule } from './favorites/favorites.module';
import { BannersModule } from './banners/banners.module';
import { ReviewsModule } from './reviews/reviews.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { SuggestionsModule } from './suggestions/suggestions.module';

@Module({
  imports: [
    UsersModule,
    ProductsModule,
    OrdersModule,
    AddressesModule,
    MerchantModule,
    MerchantNotificationModule,
    UploadModule,
    BalanceModule,
    CouponModule,
    NotificationsModule,
    ServiceOrdersModule,
    CustomerMessagesModule,
    PointsModule,
    FavoritesModule,
    BannersModule,
    ReviewsModule,
    DashboardModule,
    SuggestionsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
