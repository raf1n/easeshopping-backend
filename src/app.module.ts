import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { validateEnv } from './config/env';
import { dataSourceOptions } from './database/data-source';
import { AddressesModule } from './modules/addresses/addresses.module';
import { AdvertisementsModule } from './modules/advertisements/advertisements.module';
import { AuthModule } from './modules/auth/auth.module';
import { BlogCategoriesModule } from './modules/blog-categories/blog-categories.module';
import { BlogCommentsModule } from './modules/blog-comments/blog-comments.module';
import { BlogsModule } from './modules/blogs/blogs.module';
import { BrandsModule } from './modules/brands/brands.module';
import { CartModule } from './modules/cart/cart.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { CouponsModule } from './modules/coupons/coupons.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { FeaturedCategoriesModule } from './modules/featured-categories/featured-categories.module';
import { FileUploadModule } from './modules/file-upload/file-upload.module';
import { FlashSaleModule } from './modules/flash-sale/flash-sale.module';
import { HealthController } from './modules/health/health.controller';
import { HomeModule } from './modules/home/home.module';
import { InventoriesModule } from './modules/inventories/inventories.module';
import { MegaMenuCategoriesModule } from './modules/mega-menu-categories/mega-menu-categories.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PopularCategoriesModule } from './modules/popular-categories/popular-categories.module';
import { ProductsModule } from './modules/products/products.module';
import { ReportedItemsModule } from './modules/reported-items/reported-items.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { SeoModule } from './modules/seo/seo.module';
import { SlidersModule } from './modules/sliders/sliders.module';
import { SubCategoriesModule } from './modules/sub-categories/sub-categories.module';
import { SubscribersModule } from './modules/subscribers/subscribers.module';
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
    ScheduleModule.forRoot(),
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
    BlogCategoriesModule,
    BlogsModule,
    BlogCommentsModule,
    SlidersModule,
    AdvertisementsModule,
    FlashSaleModule,
    SeoModule,
    PopularCategoriesModule,
    FeaturedCategoriesModule,
    MegaMenuCategoriesModule,
    SubscribersModule,
    HomeModule,
    DashboardModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
