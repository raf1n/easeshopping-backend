import { PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { BlankToNull } from '../../../../common/decorators/blank-to-null.decorator';
import { PagedQueryDto } from '../../../../common/dto/list-query.dto';
import { PageOf } from '../../../../common/dto/page.dto';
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

  @IsOptional()
  @IsBoolean()
  isShowHomepage?: boolean;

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

export class BlogsQueryDto extends PagedQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  categorySlug?: string;

  /** `true` lists only the posts chosen for the home page. */
  @Transform(({ value }: { value: unknown }) => value === 'true')
  @IsOptional()
  @IsBoolean()
  isShowHomepage?: boolean;
}

export class BlogPage extends PageOf(Blog) {}
