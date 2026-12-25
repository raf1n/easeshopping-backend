import { PartialType, PickType } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { STATUSES, type Status } from '../../../../common/status';
import { SubCategory } from '../entities/sub-category.entity';

export class CreateSubCategoryDto {
  @IsString()
  @IsNotEmpty()
  catSlug: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  subcatName: string;

  @IsOptional()
  @IsIn(STATUSES)
  subcatStatus?: Status;
}

export class UpdateSubCategoryDto extends PartialType(CreateSubCategoryDto, { skipNullProperties: false }) {}

/** A row of the admin table. */
export class SubCategoryRow extends PickType(SubCategory, [
  'id',
  'slug',
  'catSlug',
  'subcatName',
  'subcatStatus',
] as const) {
  catName: string;
}
