import { PartialType } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateFeaturedCategoryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  catSlug: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  catName: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  image?: string;
}

export class UpdateFeaturedCategoryDto extends PartialType(CreateFeaturedCategoryDto, {
  skipNullProperties: false,
}) {}
