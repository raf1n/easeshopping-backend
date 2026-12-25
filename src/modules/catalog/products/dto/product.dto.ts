import { OmitType, PartialType } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { BlankToNull } from '../../../../common/decorators/blank-to-null.decorator';
import { STATUSES, type Status } from '../../../../common/status';
import { APPROVAL_STATUSES, type ApprovalStatus } from '../entities/product.entity';

/** The most that a money column can hold. */
export const MAX_PRICE = 9_999_999_999.99;
const MAX_STOCK = 1_000_000;

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  productName: string;

  @IsString()
  @IsNotEmpty()
  catSlug: string;

  @BlankToNull()
  @IsOptional()
  @IsString()
  subCatSlug?: string | null;

  @BlankToNull()
  @IsOptional()
  @IsString()
  brandSlug?: string | null;

  @IsNumber()
  @Min(0)
  @Max(MAX_PRICE)
  price: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(MAX_PRICE)
  offerPrice?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_STOCK)
  stock?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  weight?: number | null;

  @IsString()
  description: string;

  @IsArray()
  @IsString({ each: true })
  imageURL: string[];

  @IsOptional()
  @IsString()
  seoTitle?: string;

  @IsOptional()
  @IsString()
  seoDescription?: string;

  @IsOptional()
  @IsIn(STATUSES)
  status?: Status;

  /** Admins only. Ignored when a seller sends it. */
  @IsOptional()
  @IsIn(APPROVAL_STATUSES)
  approvalStatus?: ApprovalStatus;

  /** Admins only. Ignored when a seller sends it. */
  @IsOptional()
  @IsBoolean()
  isTopProduct?: boolean;

  /** Admins only. Ignored when a seller sends it. */
  @IsOptional()
  @IsBoolean()
  isNewArrival?: boolean;

  /** Admins only. Ignored when a seller sends it. */
  @IsOptional()
  @IsBoolean()
  isBestProduct?: boolean;

  /** Admins only. Ignored when a seller sends it. */
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  /** Admins only. Ignored when a seller sends it. */
  @IsOptional()
  @IsBoolean()
  isPopular?: boolean;
}

/** Stock changes only through inventory entries and orders. */
export class UpdateProductDto extends PartialType(OmitType(CreateProductDto, ['stock'] as const), {
  skipNullProperties: false,
}) {}
