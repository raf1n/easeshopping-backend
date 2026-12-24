import { PartialType } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { BlankToNull } from '../../../../common/decorators/blank-to-null.decorator';
import { STATUSES, type Status } from '../../../../common/status';
import { Blog } from '../entities/blog.entity';

export class CreateBlogDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  title: string;

  @BlankToNull()
  @IsOptional()
  @IsString()
  @MaxLength(200)
  categorySlug?: string;

  /** The category's name. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  imageURL?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  /** HTML from the editor. */
  @IsOptional()
  @IsString()
  @MaxLength(100_000)
  longDescription?: string;

  /** `yes` or `no`. */
  @IsOptional()
  @IsIn(['yes', 'no'])
  isShowHomepage?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  seoTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  seoDescription?: string;

  /** The author's slug. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  postBy?: string;

  @IsOptional()
  @IsIn(STATUSES)
  status?: Status;
}

export class UpdateBlogDto extends PartialType(CreateBlogDto, { skipNullProperties: false }) {}

export class BlogCategoryQueryDto {
  /** The category's name. */
  @IsString()
  @MaxLength(100)
  category: string;
}

export class PublicBlogs {
  allBlogs: Blog[];
  latestBlogs: Blog[];
}
