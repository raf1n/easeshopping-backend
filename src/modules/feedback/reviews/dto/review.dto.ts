import { OmitType, PickType } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { PageOf } from '../../../../common/dto/page.dto';
import { Product } from '../../../catalog/products/entities/product.entity';
import { Reviewer, ReviewerContact, toReviewer } from '../../../accounts/users/dto/user-response.dto';
import { Review } from '../entities/review.entity';

export class CreateReviewDto {
  @IsString()
  @IsNotEmpty()
  productSlug: string;

  /** The order in which the customer bought the product. */
  @IsString()
  @IsNotEmpty()
  orderSlug: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsString()
  @MaxLength(2000)
  message: string;

  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;
}

/** A customer's own review. */
export class ReviewWithProduct extends OmitType(Review, [
  'order',
  'user',
  'seller',
  'reviewProducts',
] as const) {
  reviewProducts: Product;
}

/** A review on the product page. Leaves out who wrote it, beyond their name and picture, and in which order. */
export class PublicReview extends PickType(Review, [
  'id',
  'slug',
  'productSlug',
  'name',
  'message',
  'rating',
  'createdAt',
] as const) {
  user: Reviewer;
}

export function toPublicReview(review: Review): PublicReview {
  const { id, slug, productSlug, name, message, rating, createdAt, user } = review;
  return { id, slug, productSlug, name, message, rating, createdAt, user: toReviewer(user) };
}

/** A review as admins and the product's seller see it. */
export class ManagedReview extends ReviewWithProduct {
  user: ReviewerContact;
}

export class ReviewWithProductPage extends PageOf(ReviewWithProduct) {}

export class PublicReviewPage extends PageOf(PublicReview) {}

export class ManagedReviewPage extends PageOf(ManagedReview) {}
