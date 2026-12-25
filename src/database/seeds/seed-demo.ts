import { IsNull, type DataSource } from 'typeorm';
import { Advertisement } from '../../modules/content/advertisements/entities/advertisement.entity';
import { BlogCategory } from '../../modules/content/blog-categories/entities/blog-category.entity';
import { Blog } from '../../modules/content/blogs/entities/blog.entity';
import { Brand } from '../../modules/catalog/brands/entities/brand.entity';
import { Category } from '../../modules/catalog/categories/entities/category.entity';
import { Coupon } from '../../modules/sales/coupons/entities/coupon.entity';
import { FeaturedCategory } from '../../modules/content/featured-categories/entities/featured-category.entity';
import { FLASH_SALE_BANNER, FlashSale } from '../../modules/content/flash-sale/entities/flash-sale.entity';
import { MegaCategory } from '../../modules/content/mega-menu-categories/entities/mega-category.entity';
import { PopularCategory } from '../../modules/content/popular-categories/entities/popular-category.entity';
import { Product } from '../../modules/catalog/products/entities/product.entity';
import { Slider } from '../../modules/content/sliders/entities/slider.entity';
import { SubCategory } from '../../modules/catalog/sub-categories/entities/sub-category.entity';
import { User } from '../../modules/accounts/users/entities/user.entity';
import * as demo from './demo-data';
import { insertMissing, runSeed } from './seeding';
import { seedSiteContent } from './site-content';

/** Fills a development shop. Rows that already exist are left as they are. */
export async function seedDemo(dataSource: DataSource): Promise<void> {
  if (process.env.NODE_ENV === 'production') throw new Error('Demo data cannot be added in production');

  await dataSource.transaction(async (manager) => {
    await seedSiteContent(manager);
    await insertMissing(manager, User, [demo.seller]);
    await insertMissing(manager, Category, demo.categories);
    await insertMissing(manager, SubCategory, demo.subCategories);
    await insertMissing(manager, Brand, demo.brands);
    await insertMissing(manager, Product, demo.products);
    await insertMissing(manager, Coupon, [demo.coupon]);
    await insertMissing(manager, Slider, demo.sliders);
    await insertMissing(manager, FlashSale, demo.flashSaleProducts);
    await insertMissing(manager, PopularCategory, demo.popularCategories);
    await insertMissing(manager, FeaturedCategory, demo.featuredCategories);
    await insertMissing(manager, MegaCategory, demo.megaCategories);
    await insertMissing(manager, BlogCategory, [demo.blogCategory]);
    await insertMissing(manager, Blog, demo.blogs);

    // Fills the banners that nobody has designed yet.
    for (const { adName, ...design } of demo.advertisements) {
      await manager.update(Advertisement, { adName, adImage: IsNull() }, design);
    }
    await manager.update(FlashSale, { name: FLASH_SALE_BANNER, title: IsNull() }, demo.flashSaleBanner);
  });
}

if (require.main === module) void runSeed(seedDemo);
