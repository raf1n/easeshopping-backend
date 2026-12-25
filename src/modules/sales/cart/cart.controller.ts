import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { DeletedResponse } from '../../../common/dto/deleted-response.dto';
import { UserProductQueryDto, UserSlugQueryDto } from '../../../common/dto/user-slug-query.dto';
import { assertSelfOrAdmin } from '../../../common/utils/ownership';
import { CartService } from './cart.service';
import { AddToCartDto, CartProduct, CartRowQueryDto, UpdateCartDto } from './dto/cart.dto';
import { CartItem } from './entities/cart-item.entity';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Post()
  add(@Body() dto: AddToCartDto, @CurrentUser() user: AuthUser): Promise<CartItem> {
    return this.cartService.add(user.slug, dto);
  }

  @Get()
  findAll(@Query() { userSlug }: UserSlugQueryDto, @CurrentUser() user: AuthUser): Promise<CartProduct[]> {
    assertSelfOrAdmin(user, { slug: userSlug });
    return this.cartService.findAll(userSlug);
  }

  @Patch()
  updateQuantity(
    @Query() { cartSlug }: CartRowQueryDto,
    @Body() { quantity }: UpdateCartDto,
    @CurrentUser() user: AuthUser,
  ): Promise<CartItem> {
    return this.cartService.updateQuantity(cartSlug, quantity, user);
  }

  @Delete()
  remove(
    @Query() { userSlug, productSlug }: UserProductQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<CartItem> {
    assertSelfOrAdmin(user, { slug: userSlug });
    return this.cartService.remove(userSlug, productSlug);
  }

  @Delete('delete_all/:userSlug')
  clear(@Param('userSlug') userSlug: string, @CurrentUser() user: AuthUser): Promise<DeletedResponse> {
    assertSelfOrAdmin(user, { slug: userSlug });
    return this.cartService.clear(userSlug);
  }
}
