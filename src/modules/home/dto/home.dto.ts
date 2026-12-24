import { Advertisement } from '../../advertisements/entities/advertisement.entity';
import { Brand } from '../../brands/entities/brand.entity';
import { CartProduct } from '../../cart/dto/cart.dto';
import { Category } from '../../categories/entities/category.entity';
import { FeaturedCategory } from '../../featured-categories/entities/featured-category.entity';
import { FlashSale } from '../../flash-sale/entities/flash-sale.entity';
import { PopularCategory } from '../../popular-categories/entities/popular-category.entity';
import { Slider } from '../../sliders/entities/slider.entity';
import { SubCategory } from '../../sub-categories/entities/sub-category.entity';
import { User } from '../../users/entities/user.entity';
import { WishlistProduct } from '../../wishlist/dto/wishlist.dto';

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
