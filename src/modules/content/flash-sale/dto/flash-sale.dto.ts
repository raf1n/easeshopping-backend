import { PartialType } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { STATUSES, type Status } from '../../../../common/status';

/** Puts a product on sale. */
export class CreateFlashSaleDto {
  @IsString()
  @IsNotEmpty()
  productSlug: string;

  @IsOptional()
  @IsIn(STATUSES)
  status?: Status;
}

export class UpdateFlashSaleDto extends PartialType(CreateFlashSaleDto, { skipNullProperties: false }) {}

/** The flash sale's banner. */
export class FlashSaleContentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  offer?: string;

  /** When the sale ends. */
  @IsOptional()
  @IsString()
  @MaxLength(50)
  time?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  imageHome?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  imageFlash?: string;

  @IsOptional()
  @IsIn(STATUSES)
  status?: Status;
}
