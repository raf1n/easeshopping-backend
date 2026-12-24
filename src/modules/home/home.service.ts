import { Injectable } from '@nestjs/common';
import { AdvertisementsService } from '../advertisements/advertisements.service';
import { BrandsService } from '../brands/brands.service';
import { CartService } from '../cart/cart.service';
import { CategoriesService } from '../categories/categories.service';
import { FeaturedCategoriesService } from '../featured-categories/featured-categories.service';
import { FlashSaleService } from '../flash-sale/flash-sale.service';
import { PopularCategoriesService } from '../popular-categories/popular-categories.service';
import { SlidersService } from '../sliders/sliders.service';
import { SubCategoriesService } from '../sub-categories/sub-categories.service';
import { UsersService } from '../users/users.service';
import { WishlistService } from '../wishlist/wishlist.service';
import type { HomePage, SiteData, SiteDataWithUser } from './dto/home.dto';

/** The row that holds the flash sale banner. The misspelling is what both frontends use. */
const FLASH_SALE_BANNER = 'flashcontnet';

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
        this.advertisementsService.findActive('Slider Banner One'),
        this.advertisementsService.findActive('Slider Banner Two'),
        this.advertisementsService.findActive('Homepage Single Banner One'),
        this.advertisementsService.findActive('Homepage Single Banner Two'),
        this.popularCategoriesService.findAll(),
        this.featuredCategoriesService.findAll(),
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
