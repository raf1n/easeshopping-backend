import { IsOptional, IsString, MaxLength } from 'class-validator';

/** What SSLCommerz posts back. Only the references are read: the rest cannot be trusted. */
export class PaymentCallbackDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  val_id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  tran_id?: string;
}
