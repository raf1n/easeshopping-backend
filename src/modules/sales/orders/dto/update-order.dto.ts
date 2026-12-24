import { IsIn, IsOptional } from 'class-validator';
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  type OrderStatus,
  type PaymentStatus,
} from '../entities/order.entity';

export class UpdateOrderDto {
  @IsOptional()
  @IsIn(ORDER_STATUSES)
  orderStatus?: OrderStatus;

  @IsOptional()
  @IsIn(PAYMENT_STATUSES)
  paymentStatus?: PaymentStatus;
}
