import { PartialType } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { STATUSES } from '../../../common/status';

export class CreateBrandDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  logo?: string;

  @IsOptional()
  @IsIn(STATUSES)
  status?: string;
}

export class UpdateBrandDto extends PartialType(CreateBrandDto, { skipNullProperties: false }) {}
