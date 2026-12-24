import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { DeletedResponse } from '../../common/dto/deleted-response.dto';
import { assertSelfOrAdmin } from '../../common/utils/ownership';
import { AddToWishlistDto, AddToWishlistResponse, WishlistProduct } from './dto/wishlist.dto';
import { WishlistItem } from './entities/wishlist-item.entity';
import { WishlistService } from './wishlist.service';

@Controller('wishlist')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Post()
  async add(
    @Body() { slug }: AddToWishlistDto,
    @CurrentUser() user: AuthUser,
  ): Promise<AddToWishlistResponse> {
    return { data: await this.wishlistService.add(user.slug, slug), message: 'success-wishlist' };
  }

  @Get()
  findAll(@Query('user_slug') userSlug: string, @CurrentUser() user: AuthUser): Promise<WishlistProduct[]> {
    assertSelfOrAdmin(user, { slug: userSlug });
    return this.wishlistService.findAll(userSlug);
  }

  @Delete()
  remove(
    @Query('user_slug') userSlug: string,
    @Query('product_slug') productSlug: string,
    @CurrentUser() user: AuthUser,
  ): Promise<WishlistItem> {
    assertSelfOrAdmin(user, { slug: userSlug });
    return this.wishlistService.remove(userSlug, productSlug);
  }

  @Delete('delete_all/:user_slug')
  clear(@Param('user_slug') userSlug: string, @CurrentUser() user: AuthUser): Promise<DeletedResponse> {
    assertSelfOrAdmin(user, { slug: userSlug });
    return this.wishlistService.clear(userSlug);
  }
}
