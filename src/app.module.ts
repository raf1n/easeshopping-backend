import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { validateEnv } from './config/env';
import { dataSourceOptions } from './database/data-source';
import { AddressesModule } from './modules/addresses/addresses.module';
import { AuthModule } from './modules/auth/auth.module';
import { BrandsModule } from './modules/brands/brands.module';
import { CartModule } from './modules/cart/cart.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { CouponsModule } from './modules/coupons/coupons.module';
import { FileUploadModule } from './modules/file-upload/file-upload.module';
import { HealthController } from './modules/health/health.controller';
import { InventoriesModule } from './modules/inventories/inventories.module';
import { OrdersModule } from './modules/orders/orders.module';
import { ProductsModule } from './modules/products/products.module';
import { ReportedItemsModule } from './modules/reported-items/reported-items.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { SubCategoriesModule } from './modules/sub-categories/sub-categories.module';
import { UsersModule } from './modules/users/users.module';
import { WishlistModule } from './modules/wishlist/wishlist.module';
import { WithdrawMethodsModule } from './modules/withdraw-methods/withdraw-methods.module';
import { WithdrawsModule } from './modules/withdraws/withdraws.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: process.env.NODE_ENV === 'test',
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => dataSourceOptions(config.getOrThrow('DATABASE_URL')),
    }),
    AuthModule,
    UsersModule,
    CategoriesModule,
    SubCategoriesModule,
    BrandsModule,
    ProductsModule,
    InventoriesModule,
    FileUploadModule,
    CartModule,
    WishlistModule,
    AddressesModule,
    CouponsModule,
    OrdersModule,
    ReviewsModule,
    ReportedItemsModule,
    WithdrawMethodsModule,
    WithdrawsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
