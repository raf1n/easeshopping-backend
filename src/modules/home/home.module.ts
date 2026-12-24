import { Module } from '@nestjs/common';
import { AdvertisementsModule } from '../advertisements/advertisements.module';
import { BrandsModule } from '../brands/brands.module';
import { CartModule } from '../cart/cart.module';
import { CategoriesModule } from '../categories/categories.module';
import { FeaturedCategoriesModule } from '../featured-categories/featured-categories.module';
import { FlashSaleModule } from '../flash-sale/flash-sale.module';
import { PopularCategoriesModule } from '../popular-categories/popular-categories.module';
import { SlidersModule } from '../sliders/sliders.module';
import { SubCategoriesModule } from '../sub-categories/sub-categories.module';
import { UsersModule } from '../users/users.module';
import { WishlistModule } from '../wishlist/wishlist.module';
import { HomeController } from './home.controller';
import { HomeService } from './home.service';

@Module({
  imports: [
    AdvertisementsModule,
    BrandsModule,
    CartModule,
    CategoriesModule,
    FeaturedCategoriesModule,
    FlashSaleModule,
    PopularCategoriesModule,
    SlidersModule,
    SubCategoriesModule,
    UsersModule,
    WishlistModule,
  ],
  controllers: [HomeController],
  providers: [HomeService],
})
export class HomeModule {}
