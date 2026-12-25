import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { OptionalAuth, Public, Roles } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { assertSelfOrAdmin } from '../../../common/utils/ownership';
import { ManagedProductsQueryDto, ProductFilterDto } from './dto/product-query.dto';
import { ProductPage, ShopPage, ShopProducts } from './dto/product-response.dto';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { Product } from './entities/product.entity';
import { ProductsService } from './products.service';

@Roles('seller', 'admin')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  create(@Body() dto: CreateProductDto, @CurrentUser() user: AuthUser): Promise<Product> {
    return this.productsService.create(dto, user);
  }

  @Public()
  @Get()
  findShopProducts(): Promise<ShopProducts> {
    return this.productsService.findShopProducts();
  }

  @Public()
  @Get('filter')
  filter(@Query() query: ProductFilterDto): Promise<ProductPage> {
    return this.productsService.filter(query);
  }

  @Public()
  @Get('filter-by-shop/:sellerSlug')
  filterByShop(@Param('sellerSlug') sellerSlug: string, @Query() query: ProductFilterDto): Promise<ShopPage> {
    return this.productsService.filterByShop(sellerSlug, query);
  }

  @Roles('admin')
  @Get('admin')
  findForAdmin(@Query() query: ManagedProductsQueryDto): Promise<ProductPage> {
    return this.productsService.findForManagement(query);
  }

  @Public()
  @Get('admin/related/:catSlug')
  findRelated(@Param('catSlug') catSlug: string): Promise<Product[]> {
    return this.productsService.findRelated(catSlug);
  }

  @Get('seller/:slug')
  findForSeller(
    @Param('slug') slug: string,
    @Query() query: ManagedProductsQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ProductPage> {
    assertSelfOrAdmin(user, { slug });
    return this.productsService.findForManagement(query, slug);
  }

  @OptionalAuth()
  @Get(':slug')
  findOne(@Param('slug') slug: string, @CurrentUser() user?: AuthUser): Promise<Product> {
    return this.productsService.findOne(slug, user);
  }

  @Patch(':slug')
  update(
    @Param('slug') slug: string,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: AuthUser,
  ): Promise<Product> {
    return this.productsService.update(slug, dto, user);
  }

  @Delete(':slug')
  remove(@Param('slug') slug: string, @CurrentUser() user: AuthUser): Promise<Product> {
    return this.productsService.remove(slug, user);
  }
}
