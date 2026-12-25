import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { DeletedResponse } from '../../../common/dto/deleted-response.dto';
import { UserProductQueryDto, UserSlugQueryDto } from '../../../common/dto/user-slug-query.dto';
import { assertSelfOrAdmin } from '../../../common/utils/ownership';
import { AddToWishlistDto, WishlistProduct } from './dto/wishlist.dto';
import { WishlistItem } from './entities/wishlist-item.entity';
import { WishlistService } from './wishlist.service';

@Controller('wishlist')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Post()
  add(@Body() { slug }: AddToWishlistDto, @CurrentUser() user: AuthUser): Promise<WishlistProduct> {
    return this.wishlistService.add(user.slug, slug);
  }

  @Get()
  findAll(
    @Query() { userSlug }: UserSlugQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<WishlistProduct[]> {
    assertSelfOrAdmin(user, { slug: userSlug });
    return this.wishlistService.findAll(userSlug);
  }

  @Delete()
  remove(
    @Query() { userSlug, productSlug }: UserProductQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<WishlistItem> {
    assertSelfOrAdmin(user, { slug: userSlug });
    return this.wishlistService.remove(userSlug, productSlug);
  }

  @Delete('delete_all/:userSlug')
  clear(@Param('userSlug') userSlug: string, @CurrentUser() user: AuthUser): Promise<DeletedResponse> {
    assertSelfOrAdmin(user, { slug: userSlug });
    return this.wishlistService.clear(userSlug);
  }
}
