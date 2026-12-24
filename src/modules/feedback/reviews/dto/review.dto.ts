import { OmitType } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Product } from '../../../catalog/products/entities/product.entity';
import { Reviewer, ReviewerContact } from '../../../accounts/users/dto/user-response.dto';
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
export class ReviewWithProduct extends OmitType(Review, ['order', 'user', 'reviewProducts'] as const) {
  reviewProducts: Product;
}

export class PublicReview extends ReviewWithProduct {
  user: Reviewer;
}

/** A review as admins and the product's seller see it. */
export class ManagedReview extends ReviewWithProduct {
  user: ReviewerContact;
}
