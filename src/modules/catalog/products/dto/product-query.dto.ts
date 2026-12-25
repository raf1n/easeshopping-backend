import { Transform, Type } from 'class-transformer';
import { IsIn, IsNumber, IsOptional, IsString } from 'class-validator';
import { BlankToNull } from '../../../../common/decorators/blank-to-null.decorator';
import { PagedQueryDto } from '../../../../common/dto/list-query.dto';

export const HIGHLIGHTS = [
  'isTopProduct',
  'isNewArrival',
  'isBestProduct',
  'isFeatured',
  'isPopular',
] as const;
export type Highlight = (typeof HIGHLIGHTS)[number];

/** The storefront sends several values separated by spaces. */
const SplitBySpaces = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.split(/\s+/).filter(Boolean) : value,
  );

export const PRODUCT_VIEWS = ['outOfStock', 'pending', 'fromSellers'] as const;
export type ProductView = (typeof PRODUCT_VIEWS)[number];

export class ManagedProductsQueryDto extends PagedQueryDto {
  /** Without it, every product is listed. */
  @IsOptional()
  @IsIn(PRODUCT_VIEWS)
  view?: ProductView;
}

export class ProductFilterDto extends PagedQueryDto {
  /** Category slugs, or parts of them, separated by spaces. */
  @SplitBySpaces()
  @IsOptional()
  @IsString({ each: true })
  categories?: string[];

  /** Brand slugs, or parts of them, separated by spaces. */
  @SplitBySpaces()
  @IsOptional()
  @IsString({ each: true })
  brands?: string[];

  @IsOptional()
  @IsString()
  subCategory?: string;

  @BlankToNull()
  @IsOptional()
  @IsIn(HIGHLIGHTS)
  highlight?: Highlight | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  min?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  max?: number;
}
