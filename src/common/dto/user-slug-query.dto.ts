import { IsNotEmpty, IsString } from 'class-validator';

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
