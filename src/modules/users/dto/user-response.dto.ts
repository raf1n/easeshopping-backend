import { PickType } from '@nestjs/swagger';
import { Product } from '../../products/entities/product.entity';
import { User } from '../entities/user.entity';

/** A seller as anyone may see them. */
export class PublicSeller extends PickType(User, [
  'id',
  'slug',
  'fullName',
  'email',
  'phone',
  'avatar',
  'status',
  'shop',
  'createdAt',
] as const) {}

export class SellerWithProducts extends PublicSeller {
  sellerProducts: Product[];
}

export function toPublicSeller(user: User): PublicSeller {
  const { id, slug, fullName, email, phone, avatar, status, shop, createdAt } = user;
  return { id, slug, fullName, email, phone, avatar, status, shop, createdAt };
}

/** The author of a review, as anyone may see them. */
export class Reviewer extends PickType(User, ['slug', 'fullName', 'avatar'] as const) {}

export function toReviewer({ slug, fullName, avatar }: User): Reviewer {
  return { slug, fullName, avatar };
}
