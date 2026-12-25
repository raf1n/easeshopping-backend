import { Module } from '@nestjs/common';
import { AdvertisementsModule } from '../../content/advertisements/advertisements.module';
import { BrandsModule } from '../../catalog/brands/brands.module';
import { CartModule } from '../../sales/cart/cart.module';
import { CategoriesModule } from '../../catalog/categories/categories.module';
import { FeaturedCategoriesModule } from '../../content/featured-categories/featured-categories.module';
import { FlashSaleModule } from '../../content/flash-sale/flash-sale.module';
import { PopularCategoriesModule } from '../../content/popular-categories/popular-categories.module';
import { SlidersModule } from '../../content/sliders/sliders.module';
import { SubCategoriesModule } from '../../catalog/sub-categories/sub-categories.module';
import { UsersModule } from '../../accounts/users/users.module';
import { WishlistModule } from '../../sales/wishlist/wishlist.module';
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
