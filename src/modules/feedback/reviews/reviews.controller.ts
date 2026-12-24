import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Public, Roles } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { ListQueryDto } from '../../../common/dto/list-query.dto';
import { UpdateStatusDto } from '../../../common/dto/update-status.dto';
import { UserSlugQueryDto } from '../../../common/dto/user-slug-query.dto';
import { assertSelfOrAdmin } from '../../../common/utils/ownership';
import { CreateReviewDto, ManagedReview, PublicReview, ReviewWithProduct } from './dto/review.dto';
import { Review } from './entities/review.entity';
import { ReviewsService } from './reviews.service';

@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  create(@Body() dto: CreateReviewDto, @CurrentUser() user: AuthUser): Promise<Review> {
    return this.reviewsService.create(dto, user);
  }

  @Get()
  findForCustomer(
    @Query() { userSlug }: UserSlugQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ReviewWithProduct[]> {
    assertSelfOrAdmin(user, { slug: userSlug });
    return this.reviewsService.findForCustomer(userSlug);
  }

  @Public()
  @Get('reviewProducts/:productSlug')
  findForProduct(@Param('productSlug') productSlug: string): Promise<PublicReview[]> {
    return this.reviewsService.findForProduct(productSlug);
  }

  @Roles('admin')
  @Get('findAllForAdmin')
  findForAdmin(@Query() query: ListQueryDto): Promise<ManagedReview[]> {
    return this.reviewsService.findForManagement(query);
  }

  @Roles('seller', 'admin')
  @Get('findAllForSeller/:sellerSlug')
  findForSeller(
    @Param('sellerSlug') sellerSlug: string,
    @Query() query: ListQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ManagedReview[]> {
    assertSelfOrAdmin(user, { slug: sellerSlug });
    return this.reviewsService.findForManagement(query, sellerSlug);
  }

  @Roles('seller', 'admin')
  @Get(':slug')
  findOne(@Param('slug') slug: string, @CurrentUser() user: AuthUser): Promise<ManagedReview> {
    return this.reviewsService.findOne(slug, user);
  }

  @Roles('admin')
  @Patch(':slug')
  updateStatus(@Param('slug') slug: string, @Body() { status }: UpdateStatusDto): Promise<Review> {
    return this.reviewsService.updateStatus(slug, status);
  }

  @Roles('admin')
  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<Review> {
    return this.reviewsService.remove(slug);
  }
}
