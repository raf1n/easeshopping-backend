import { MessageResponse } from '../../../common/dto/message-response.dto';
import { PublicSeller } from '../../users/dto/user-response.dto';
import { Product } from '../entities/product.entity';

export class CreateProductResponse extends MessageResponse {
  data: Product;
}

export class ShopProducts {
  featuredProducts: Product[];
  topProducts: Product[];
  popularProducts: Product[];
  bestProducts: Product[];
  newProducts: Product[];
  allProductData: Product[];
}

export class SellerProductTables {
  allProductData: Product[];
  stockOutProducts: Product[];
  sellerPendingProducts: Product[];
}

export class AdminProductTables extends SellerProductTables {
  sellerProducts: Product[];
}

export class FilteredProducts {
  filteredProducts: Product[];
  count: number;
}

export class FilteredShopProducts extends FilteredProducts {
  /** Null when no active seller has this shop name. */
  sellerData: PublicSeller | null;
}
