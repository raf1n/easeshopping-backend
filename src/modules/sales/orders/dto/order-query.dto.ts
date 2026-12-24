import { IntersectionType } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { BlankToNull } from '../../../../common/decorators/blank-to-null.decorator';
import { PagedQueryDto } from '../../../../common/dto/list-query.dto';
import { UserSlugQueryDto } from '../../../../common/dto/user-slug-query.dto';
import {
  ORDER_STATUSES,
  PAYMENT_METHODS,
  type OrderStatus,
  type PaymentMethod,
} from '../entities/order.entity';

export class OrdersQueryDto extends PagedQueryDto {
  @BlankToNull()
  @IsOptional()
  @IsIn(ORDER_STATUSES)
  orderStatus?: OrderStatus | null;

  @BlankToNull()
  @IsOptional()
  @IsIn(PAYMENT_METHODS)
  paymentMethod?: PaymentMethod | null;
}

export class CustomerOrdersQueryDto extends IntersectionType(OrdersQueryDto, UserSlugQueryDto) {}

export class SellerOrderQueryDto {
  @IsString()
  @IsNotEmpty()
  sellerSlug: string;

  @IsString()
  @IsNotEmpty()
  orderSlug: string;
}
