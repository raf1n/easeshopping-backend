import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

/** Search and sorting, shared by the admin tables. */
export class ListQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsString()
  sortBy?: string;

  /** `asc` or `desc`. */
  @IsOptional()
  @IsString()
  sortType?: string;
}

export class PagedQueryDto extends ListQueryDto {
  /** Starts at 0. */
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1_000_000)
  page?: number = 0;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;
}
