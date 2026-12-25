import { Advertisement } from '../../../content/advertisements/entities/advertisement.entity';
import { Brand } from '../../../catalog/brands/entities/brand.entity';
import { CartProduct } from '../../../sales/cart/dto/cart.dto';
import { Category } from '../../../catalog/categories/entities/category.entity';
import { FeaturedCategory } from '../../../content/featured-categories/entities/featured-category.entity';
import { FlashSale } from '../../../content/flash-sale/entities/flash-sale.entity';
import { PopularCategory } from '../../../content/popular-categories/entities/popular-category.entity';
import { Slider } from '../../../content/sliders/entities/slider.entity';
import { SubCategory } from '../../../catalog/sub-categories/entities/sub-category.entity';
import { User } from '../../../accounts/users/entities/user.entity';
import { WishlistProduct } from '../../../sales/wishlist/dto/wishlist.dto';

/** What every page of the storefront needs. */
export class SiteData {
  categories: Category[];
  brands: Brand[];
  subCategories: SubCategory[];
}

export class SiteDataWithUser extends SiteData {
  user: User | null;
  cart: CartProduct[];
  wishlist: WishlistProduct[];
}

export class HomePage {
  sliders: Slider[];
  sliderOne: Advertisement | null;
  sliderTwo: Advertisement | null;
  adOne: Advertisement | null;
  adTwo: Advertisement | null;
  popularCategories: PopularCategory[];
  featuredCategories: FeaturedCategory[];
  flashSale: FlashSale | null;
}
