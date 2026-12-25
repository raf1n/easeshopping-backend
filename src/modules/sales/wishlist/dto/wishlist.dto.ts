import { IsNotEmpty, IsString } from 'class-validator';
import { Product } from '../../../catalog/products/entities/product.entity';

export class AddToWishlistDto {
  /** The product's slug. */
  @IsString()
  @IsNotEmpty()
  slug: string;
}

/** A product as it appears in the wishlist. */
export class WishlistProduct extends Product {
  wishlistSlug: string;
  userSlug: string;
}
