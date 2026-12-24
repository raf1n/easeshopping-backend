import { IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';
import { Product } from '../../../catalog/products/entities/product.entity';

export class UpdateCartDto {
  @IsInt()
  @Min(1)
  @Max(1000)
  quantity: number;
}

export class AddToCartDto extends UpdateCartDto {
  @IsString()
  @IsNotEmpty()
  productSlug: string;
}

/** A product as it appears in the cart. */
export class CartProduct extends Product {
  quantity: number;
  cartSlug: string;
}
