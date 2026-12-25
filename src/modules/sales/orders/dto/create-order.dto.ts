import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDefined,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import type { UserAddress } from '../../../accounts/users/entities/user.entity';
import { MAX_QUANTITY } from '../../cart/dto/cart.dto';
import { PAYMENT_METHODS, type PaymentMethod } from '../entities/order.entity';

export class OrderLineDto {
  /** The product's slug. */
  @IsString()
  @IsNotEmpty()
  slug: string;

  @IsInt()
  @Min(1)
  @Max(MAX_QUANTITY)
  quantity: number;
}

export class OrderAddressDto implements UserAddress {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  address: string;
}

export class CreateOrderDto {
  @IsIn(PAYMENT_METHODS)
  paymentMethod: PaymentMethod;

  /** The bKash payment's own ID. An admin checks it by hand. */
  @ValidateIf((order: CreateOrderDto) => order.paymentMethod === 'bKash')
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  transactionId?: string;

  @IsDefined()
  @ValidateNested()
  @Type(() => OrderAddressDto)
  address: OrderAddressDto;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => OrderLineDto)
  productList: OrderLineDto[];

  @IsOptional()
  @IsString()
  @MaxLength(50)
  couponCode?: string;

  /** For the payment gateway. Defaults to the customer's own number. */
  @IsOptional()
  @IsString()
  @MaxLength(50)
  userPhone?: string;

  /** What the customer was shown. The order is refused when it no longer matches. */
  @IsNumber()
  subTotal: number;

  /** What the customer was shown. The order is refused when it no longer matches. */
  @IsNumber()
  total: number;
}
