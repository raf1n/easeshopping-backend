import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, type EntityManager } from 'typeorm';
import type { AuthUser } from '../../../common/decorators/current-user.decorator';
import type { PagedQueryDto } from '../../../common/dto/list-query.dto';
import type { Page } from '../../../common/dto/page.dto';
import type { UserPageQueryDto } from '../../../common/dto/user-slug-query.dto';
import type { Status } from '../../../common/status';
import { applySearch, applySort, findPage, mapPage } from '../../../common/utils/list-query';
import { assertSelfOrAdmin } from '../../../common/utils/ownership';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import { OrderItem } from '../../sales/orders/entities/order-item.entity';
import { Product } from '../../catalog/products/entities/product.entity';
import { ProductsService } from '../../catalog/products/products.service';
import { toReviewerContact } from '../../accounts/users/dto/user-response.dto';
import { User } from '../../accounts/users/entities/user.entity';
import {
  toPublicReview,
  type CreateReviewDto,
  type ManagedReview,
  type PublicReview,
  type ReviewWithProduct,
} from './dto/review.dto';
import { Review } from './entities/review.entity';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review) private readonly reviews: Repository<Review>,
    private readonly productsService: ProductsService,
  ) {}

  /** Customers can review what they received, once for each order. */
  async create(dto: CreateReviewDto, user: AuthUser): Promise<Review> {
    return this.reviews.manager.transaction(async (manager) => {
      const { productSlug, orderSlug } = dto;
      const wasReceived = await manager.existsBy(OrderItem, {
        productSlug,
        order: { slug: orderSlug, userSlug: user.slug, orderStatus: In(['delivered', 'completed']) },
      });
      if (!wasReceived) throw new ForbiddenException('You can review a product after it is delivered');

      const { sellerSlug } = await lockProduct(manager, productSlug);
      const review = await manager.save(Review, {
        ...dto,
        slug: uniqueSlug('review'),
        userSlug: user.slug,
        sellerSlug,
      });
      await updateRatings(manager, productSlug, sellerSlug);
      return review;
    });
  }

  /** Hidden reviews leave the product page and do not count towards ratings. */
  async updateStatus(slug: string, status: Status): Promise<Review> {
    return this.reviews.manager.transaction(async (manager) => {
      const review = await manager.findOneByOrFail(Review, { slug });
      const { sellerSlug } = await lockProduct(manager, review.productSlug);
      const updated = await manager.save(Review, { ...review, status });
      await updateRatings(manager, review.productSlug, sellerSlug);
      return updated;
    });
  }

  async remove(slug: string): Promise<Review> {
    return this.reviews.manager.transaction(async (manager) => {
      const review = await manager.findOneByOrFail(Review, { slug });
      const { sellerSlug } = await lockProduct(manager, review.productSlug);
      await manager.delete(Review, { slug });
      await updateRatings(manager, review.productSlug, sellerSlug);
      return review;
    });
  }

  async findForProduct(productSlug: string, query: PagedQueryDto): Promise<Page<PublicReview>> {
    await this.productsService.assertVisible(productSlug);
    const qb = this.reviews
      .createQueryBuilder('review')
      .innerJoinAndSelect('review.user', 'user')
      .where({ productSlug, status: 'active' });
    return mapPage(await findPage(applySort(qb, query), query), toPublicReview);
  }

  async findForCustomer({ userSlug, ...query }: UserPageQueryDto): Promise<Page<ReviewWithProduct>> {
    const qb = this.reviews
      .createQueryBuilder('review')
      .innerJoinAndSelect('review.reviewProducts', 'product')
      .where({ userSlug });
    return mapPage(await findPage(applySort(qb, query), query), toReview);
  }

  /** Every review, or the reviews of one seller's products. */
  async findForManagement(query: PagedQueryDto, sellerSlug?: string): Promise<Page<ManagedReview>> {
    const qb = this.reviews
      .createQueryBuilder('review')
      .innerJoinAndSelect('review.reviewProducts', 'product')
      .innerJoinAndSelect('review.user', 'user');
    if (sellerSlug) qb.where({ sellerSlug });
    applySearch(qb, 'user.fullName', query.search);
    applySort(qb, query, { fullName: 'user.fullName', productName: 'product.productName' });
    return mapPage(await findPage(qb, query), toManagedReview);
  }

  async findOne(slug: string, user: AuthUser): Promise<ManagedReview> {
    const review = await this.reviews.findOneOrFail({
      where: { slug },
      relations: { reviewProducts: true, user: true },
    });
    assertSelfOrAdmin(user, { slug: review.sellerSlug });
    return toManagedReview(review);
  }
}

/** Reviews of one product wait for each other, so that no rating misses one of them. */
function lockProduct(manager: EntityManager, slug: string): Promise<Product> {
  return manager.findOneOrFail(Product, { where: { slug }, lock: { mode: 'pessimistic_write' } });
}

async function updateRatings(manager: EntityManager, productSlug: string, sellerSlug: string | null) {
  const productRating = await manager.average(Review, 'rating', { productSlug, status: 'active' });
  await manager.update(Product, { slug: productSlug }, { rating: productRating ?? 0 });
  if (!sellerSlug) return;

  const seller = await manager.findOneOrFail(User, {
    where: { slug: sellerSlug },
    lock: { mode: 'pessimistic_write' },
  });
  const rating = (await manager.average(Review, 'rating', { sellerSlug, status: 'active' })) ?? 0;
  await manager.update(User, { slug: sellerSlug }, { shop: { ...seller.shop, rating } });
}

function toReview({ user, order, seller, ...review }: Review): ReviewWithProduct {
  return { ...review, reviewProducts: review.reviewProducts };
}

function toManagedReview(review: Review): ManagedReview {
  return { ...toReview(review), user: toReviewerContact(review.user) };
}
