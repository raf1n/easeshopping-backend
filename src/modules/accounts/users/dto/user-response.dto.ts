import { PickType } from '@nestjs/swagger';
import { PageOf } from '../../../../common/dto/page.dto';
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

export class PublicSellerPage extends PageOf(PublicSeller) {}

export class UserPage extends PageOf(User) {}

export function toPublicSeller(user: User): PublicSeller {
  const { id, slug, fullName, email, phone, avatar, status, shop, createdAt } = user;
  return { id, slug, fullName, email, phone, avatar, status, shop, createdAt };
}

/** The author of a review, as anyone may see them. */
export class Reviewer extends PickType(User, ['fullName', 'avatar'] as const) {}

export function toReviewer({ fullName, avatar }: User): Reviewer {
  return { fullName, avatar };
}

/** The author of a review or report, as admins and the product's seller see them. */
export class ReviewerContact extends PickType(User, ['slug', 'fullName', 'avatar', 'email'] as const) {}

export function toReviewerContact({ slug, fullName, avatar, email }: User): ReviewerContact {
  return { slug, fullName, avatar, email };
}
