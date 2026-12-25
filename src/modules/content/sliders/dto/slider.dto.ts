import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { STATUSES, type Status } from '../../../../common/status';

export class CreateSliderDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  image?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  badge?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  titleOne?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  titleTwo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  productLink?: string;

  /** Position on the home page. Forms send it as text. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1000)
  serial?: number;

  @IsOptional()
  @IsIn(STATUSES)
  status?: Status;
}

export class UpdateSliderDto extends PartialType(CreateSliderDto, { skipNullProperties: false }) {}
