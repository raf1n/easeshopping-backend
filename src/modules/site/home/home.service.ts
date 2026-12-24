import { Injectable } from '@nestjs/common';
import { AdvertisementsService } from '../../content/advertisements/advertisements.service';
import { AD_PLACES } from '../../content/advertisements/entities/advertisement.entity';
import { BrandsService } from '../../catalog/brands/brands.service';
import { CartService } from '../../sales/cart/cart.service';
import { CategoriesService } from '../../catalog/categories/categories.service';
import { FeaturedCategoriesService } from '../../content/featured-categories/featured-categories.service';
import { FLASH_SALE_BANNER } from '../../content/flash-sale/entities/flash-sale.entity';
import { FlashSaleService } from '../../content/flash-sale/flash-sale.service';
import { PopularCategoriesService } from '../../content/popular-categories/popular-categories.service';
import { SlidersService } from '../../content/sliders/sliders.service';
import { SubCategoriesService } from '../../catalog/sub-categories/sub-categories.service';
import { UsersService } from '../../accounts/users/users.service';
import { WishlistService } from '../../sales/wishlist/wishlist.service';
import type { HomePage, SiteData, SiteDataWithUser } from './dto/home.dto';

@Injectable()
export class HomeService {
  constructor(
    private readonly advertisementsService: AdvertisementsService,
    private readonly brandsService: BrandsService,
    private readonly cartService: CartService,
    private readonly categoriesService: CategoriesService,
    private readonly featuredCategoriesService: FeaturedCategoriesService,
    private readonly flashSaleService: FlashSaleService,
    private readonly popularCategoriesService: PopularCategoriesService,
    private readonly slidersService: SlidersService,
    private readonly subCategoriesService: SubCategoriesService,
    private readonly usersService: UsersService,
    private readonly wishlistService: WishlistService,
  ) {}

  async getSiteData(): Promise<SiteData> {
    const [categories, brands, subCategories] = await Promise.all([
      this.categoriesService.findActive(),
      this.brandsService.findActive(),
      this.subCategoriesService.findActive(),
    ]);
    return { categories, brands, subCategories };
  }

  async getSiteDataWithUser(userSlug: string): Promise<SiteDataWithUser> {
    const [siteData, user, cart, wishlist] = await Promise.all([
      this.getSiteData(),
      this.usersService.findBySlug(userSlug),
      this.cartService.findAll(userSlug),
      this.wishlistService.findAll(userSlug),
    ]);
    return { ...siteData, user, cart, wishlist };
  }

  async getHomePage(): Promise<HomePage> {
    const [sliders, sliderOne, sliderTwo, adOne, adTwo, popularCategories, featuredCategories, flashSale] =
      await Promise.all([
        this.slidersService.findActive(),
        this.advertisementsService.findActive(AD_PLACES.sliderOne),
        this.advertisementsService.findActive(AD_PLACES.sliderTwo),
        this.advertisementsService.findActive(AD_PLACES.adOne),
        this.advertisementsService.findActive(AD_PLACES.adTwo),
        this.popularCategoriesService.findVisible(),
        this.featuredCategoriesService.findVisible(),
        this.flashSaleService.findContent(FLASH_SALE_BANNER),
      ]);
    return {
      sliders,
      sliderOne,
      sliderTwo,
      adOne,
      adTwo,
      popularCategories,
      featuredCategories,
      flashSale,
    };
  }
}
