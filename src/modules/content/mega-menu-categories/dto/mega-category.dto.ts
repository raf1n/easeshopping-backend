import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { STATUSES, type Status } from '../../../../common/status';
import { Category } from '../../../catalog/categories/entities/category.entity';
import { SubCategory } from '../../../catalog/sub-categories/entities/sub-category.entity';

export class MegaSubCategoryDto {
  @IsString()
  @MaxLength(100)
  label: string;

  /** The subcategory's slug. */
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  value: string;
}

export class CreateMegaCategoryDto {
  @IsString()
  @IsNotEmpty()
  catSlug: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  catName: string;

  /** Position in the menu. Forms send it as text. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000)
  serial?: number;

  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => MegaSubCategoryDto)
  subCatList: MegaSubCategoryDto[];

  @IsOptional()
  @IsIn(STATUSES)
  status?: Status;
}

export class UpdateMegaCategoryDto extends PartialType(CreateMegaCategoryDto, {
  skipNullProperties: false,
}) {}

/** A column of the storefront's menu. */
export class MegaMenuColumn {
  categoriesData: Category;
  subCatList: SubCategory[];
}
