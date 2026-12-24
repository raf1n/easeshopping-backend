import { PartialType, PickType } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { STATUSES } from '../../../common/status';
import { SubCategory } from '../entities/sub-category.entity';

export class CreateSubCategoryDto {
  @IsString()
  @IsNotEmpty()
  cat_slug: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  subcat_name: string;

  @IsOptional()
  @IsIn(STATUSES)
  subcat_status?: string;
}

export class UpdateSubCategoryDto extends PartialType(CreateSubCategoryDto, { skipNullProperties: false }) {}

/** A row of the admin table. */
export class SubCategoryRow extends PickType(SubCategory, [
  'id',
  'slug',
  'cat_slug',
  'subcat_name',
  'subcat_status',
] as const) {
  cat_name: string;
}
