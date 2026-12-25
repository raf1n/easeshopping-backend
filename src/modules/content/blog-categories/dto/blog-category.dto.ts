import { PartialType } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { STATUSES, type Status } from '../../../../common/status';

export class CreateBlogCategoryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsIn(STATUSES)
  status?: Status;
}

export class UpdateBlogCategoryDto extends PartialType(CreateBlogCategoryDto, {
  skipNullProperties: false,
}) {}
