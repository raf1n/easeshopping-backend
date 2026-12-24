import { Module } from '@nestjs/common';
import { AdvertisementsModule } from './advertisements/advertisements.module';
import { BlogCategoriesModule } from './blog-categories/blog-categories.module';
import { BlogCommentsModule } from './blog-comments/blog-comments.module';
import { BlogsModule } from './blogs/blogs.module';
import { FeaturedCategoriesModule } from './featured-categories/featured-categories.module';
import { FlashSaleModule } from './flash-sale/flash-sale.module';
import { MegaMenuCategoriesModule } from './mega-menu-categories/mega-menu-categories.module';
import { PopularCategoriesModule } from './popular-categories/popular-categories.module';
import { SeoModule } from './seo/seo.module';
import { SlidersModule } from './sliders/sliders.module';
import { SubscribersModule } from './subscribers/subscribers.module';

@Module({
  imports: [
    BlogsModule,
    BlogCategoriesModule,
    BlogCommentsModule,
    SlidersModule,
    AdvertisementsModule,
    FlashSaleModule,
    SeoModule,
    PopularCategoriesModule,
    FeaturedCategoriesModule,
    MegaMenuCategoriesModule,
    SubscribersModule,
  ],
})
export class ContentModule {}
