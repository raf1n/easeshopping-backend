import { OmitType } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { BlogComment } from '../entities/blog-comment.entity';

export class CreateBlogCommentDto {
  @IsString()
  @IsNotEmpty()
  blogSlug: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  avatar?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  comment: string;
}

/** A comment as anyone may see it. */
export class PublicBlogComment extends OmitType(BlogComment, [
  'email',
  'userSlug',
  'user',
  'blog',
] as const) {}

export function toPublicBlogComment({
  email,
  userSlug,
  user,
  blog,
  ...comment
}: BlogComment): PublicBlogComment {
  return comment;
}
