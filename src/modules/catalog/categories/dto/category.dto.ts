import { PartialType } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { STATUSES, type Status } from '../../../../common/status';

export class CreateCategoryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  catName: string;

  @IsOptional()
  @IsString()
  catImage?: string;

  @IsOptional()
  @IsIn(STATUSES)
  catStatus?: Status;
}

export class UpdateCategoryDto extends PartialType(CreateCategoryDto, { skipNullProperties: false }) {}
