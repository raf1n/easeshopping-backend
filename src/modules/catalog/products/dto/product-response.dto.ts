import { PageOf } from '../../../../common/dto/page.dto';
import { PublicSeller } from '../../../accounts/users/dto/user-response.dto';
import { Product } from '../entities/product.entity';

/** A few products for each section of the home page, newest first. */
export class ShopProducts {
  featuredProducts: Product[];
  topProducts: Product[];
  popularProducts: Product[];
  bestProducts: Product[];
  newProducts: Product[];
}

export class ProductPage extends PageOf(Product) {}

export class ShopPage extends ProductPage {
  sellerData: PublicSeller;
}
