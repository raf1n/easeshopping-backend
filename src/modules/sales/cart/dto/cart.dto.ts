import { IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';
import { Product } from '../../../catalog/products/entities/product.entity';

/** The most of one product that an order, and so a cart, can hold. */
export const MAX_QUANTITY = 1000;

export class CartRowQueryDto {
  @IsString()
  @IsNotEmpty()
  cartSlug: string;
}

export class UpdateCartDto {
  @IsInt()
  @Min(1)
  @Max(MAX_QUANTITY)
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
