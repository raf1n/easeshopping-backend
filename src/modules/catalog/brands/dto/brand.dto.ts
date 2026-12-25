import { PartialType } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { STATUSES, type Status } from '../../../../common/status';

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
  status?: Status;
}

export class UpdateBrandDto extends PartialType(CreateBrandDto, { skipNullProperties: false }) {}
