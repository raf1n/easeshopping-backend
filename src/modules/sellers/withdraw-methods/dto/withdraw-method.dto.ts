import { PartialType } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { STATUSES, type Status } from '../../../../common/status';

export const MIN_WITHDRAWAL = 1000;
export const MAX_WITHDRAWAL = 500_000;

export class CreateWithdrawMethodDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name: string;

  @IsNumber()
  @Min(MIN_WITHDRAWAL)
  @Max(MAX_WITHDRAWAL)
  min: number;

  @IsNumber()
  @Min(MIN_WITHDRAWAL)
  @Max(MAX_WITHDRAWAL)
  max: number;

  /** In percent. */
  @IsNumber()
  @Min(0)
  @Max(100)
  charge: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  description?: string;

  @IsOptional()
  @IsIn(STATUSES)
  status?: Status;
}

export class UpdateWithdrawMethodDto extends PartialType(CreateWithdrawMethodDto, {
  skipNullProperties: false,
}) {}
