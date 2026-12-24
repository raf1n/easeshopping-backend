import { Transform, Type } from 'class-transformer';
import { IsIn, IsNumber, IsNumberString, IsOptional, IsString, MaxLength } from 'class-validator';
import { BlankToNull } from '../../../../common/decorators/blank-to-null.decorator';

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

export class ProductFilterDto {
  /** Starts at 0. Used with `limit`. */
  @IsOptional()
  @IsNumberString()
  page?: string;

  /** At most 100. Without it, every match is returned. */
  @IsOptional()
  @IsNumberString()
  limit?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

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
