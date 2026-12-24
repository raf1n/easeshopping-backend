import { IsNotEmpty, IsString } from 'class-validator';
import { MessageResponse } from '../../../common/dto/message-response.dto';
import { Product } from '../../products/entities/product.entity';

export class AddToWishlistDto {
  /** The product's slug. */
  @IsString()
  @IsNotEmpty()
  slug: string;
}

/** A product as it appears in the wishlist. */
export class WishlistProduct extends Product {
  wishlist_slug: string;
  user_slug: string;
}

export class AddToWishlistResponse extends MessageResponse {
  data: WishlistProduct;
}
