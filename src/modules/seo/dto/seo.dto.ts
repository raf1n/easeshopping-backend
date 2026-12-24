import { PartialType } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateSeoDto {
  /** The page these texts belong to. */
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  topic: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  seoTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  seoDescription?: string;
}

export class UpdateSeoDto extends PartialType(CreateSeoDto, { skipNullProperties: false }) {}
