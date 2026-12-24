import { IntersectionType } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { PagedQueryDto } from './list-query.dto';

/** Says whose records are asked for. */
export class UserSlugQueryDto {
  @IsString()
  @IsNotEmpty()
  userSlug: string;
}

/** One product in the cart or wishlist of a user. */
export class UserProductQueryDto extends UserSlugQueryDto {
  @IsString()
  @IsNotEmpty()
  productSlug: string;
}

/** One page of a user's records. */
export class UserPageQueryDto extends IntersectionType(PagedQueryDto, UserSlugQueryDto) {}
