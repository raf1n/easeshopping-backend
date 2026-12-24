import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDateString,
  IsDefined,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { STATUSES, type Status } from '../../../../common/status';
import type { CouponDiscount } from '../entities/coupon.entity';

const MAX_AMOUNT = 1_000_000_000;

export class CouponCodeQueryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  code: string;
}

export class CouponDiscountDto implements CouponDiscount {
  @IsIn(['amount', 'percent'])
  role: 'amount' | 'percent';

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(MAX_AMOUNT)
  value: number;
}

/** The admin form sends numbers as text. */
export class CreateCouponDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  code: string;

  @IsDefined()
  @ValidateNested()
  @Type(() => CouponDiscountDto)
  discount: CouponDiscountDto;

  /** How many orders may use this coupon. */
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MAX_AMOUNT)
  itemsNumber: number;

  /** The last day on which it can be used, as `YYYY-MM-DD`. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  @IsDateString({ strict: true })
  expiredDate: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(MAX_AMOUNT)
  minimumPurchase?: number;

  @IsOptional()
  @IsIn(STATUSES)
  status?: Status;
}

export class UpdateCouponDto extends PartialType(CreateCouponDto, { skipNullProperties: false }) {}
