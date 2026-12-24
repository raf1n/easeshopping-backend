import { IsNumberString, IsOptional, IsString, MaxLength } from 'class-validator';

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
  @IsOptional()
  @IsNumberString()
  page?: string;

  @IsOptional()
  @IsNumberString()
  limit?: string;
}
