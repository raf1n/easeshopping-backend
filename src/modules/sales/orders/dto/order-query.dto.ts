import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { BlankToNull } from '../../../../common/decorators/blank-to-null.decorator';
import { PagedQueryDto } from '../../../../common/dto/list-query.dto';
import { ORDER_STATUSES, type OrderStatus } from '../entities/order.entity';

export class CustomerOrdersQueryDto {
  @IsString()
  @IsNotEmpty()
  userSlug: string;

  @BlankToNull()
  @IsOptional()
  @IsIn(ORDER_STATUSES)
  orderStatus?: OrderStatus | null;
}

export class AdminOrdersQueryDto extends PagedQueryDto {
  /** Selects the filtered list. The other list always has every status. */
  @BlankToNull()
  @IsOptional()
  @IsIn(ORDER_STATUSES)
  orderStatus?: OrderStatus | null;
}

export class SellerOrderQueryDto {
  @IsString()
  @IsNotEmpty()
  sellerSlug: string;

  @IsString()
  @IsNotEmpty()
  orderSlug: string;
}
