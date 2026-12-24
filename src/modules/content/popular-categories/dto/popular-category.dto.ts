import { PartialType } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreatePopularCategoryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  catSlug: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  catImage?: string;
}

export class UpdatePopularCategoryDto extends PartialType(CreatePopularCategoryDto, {
  skipNullProperties: false,
}) {}
