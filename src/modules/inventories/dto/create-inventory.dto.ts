import { IsIn, IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';

/** Stock leaves only through orders, so only `stockIn` can be entered by hand. */
export class CreateInventoryDto {
  @IsString()
  @IsNotEmpty()
  product_slug: string;

  @IsInt()
  @Min(1)
  @Max(1_000_000)
  quantity: number;

  @IsIn(['stockIn'])
  type: 'stockIn';
}
