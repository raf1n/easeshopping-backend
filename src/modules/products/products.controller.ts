import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { OptionalAuth, Public, Roles } from '../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { assertSelfOrAdmin } from '../../common/utils/ownership';
import { ProductFilterDto } from './dto/product-query.dto';
import {
  AdminProductTables,
  CreateProductResponse,
  FilteredProducts,
  FilteredShopProducts,
  SellerProductTables,
  ShopProducts,
} from './dto/product-response.dto';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { Product } from './entities/product.entity';
import { ProductsService } from './products.service';

@Roles('seller', 'admin')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  async create(@Body() dto: CreateProductDto, @CurrentUser() user: AuthUser): Promise<CreateProductResponse> {
    return { data: await this.productsService.create(dto, user), message: 'success' };
  }

  @Public()
  @Get()
  findShopProducts(): Promise<ShopProducts> {
    return this.productsService.findShopProducts();
  }

  @Public()
  @Get('filter')
  filter(@Query() query: ProductFilterDto): Promise<FilteredProducts> {
    return this.productsService.filter(query);
  }

  @Public()
  @Get('filter-by-shop/:shopName')
  filterByShop(
    @Param('shopName') shopName: string,
    @Query() query: ProductFilterDto,
  ): Promise<FilteredShopProducts> {
    return this.productsService.filterByShop(shopName, query);
  }

  @Roles('admin')
  @Get('admin')
  findAdminTables(@Query() query: ListQueryDto): Promise<AdminProductTables> {
    return this.productsService.findAdminTables(query);
  }

  @Public()
  @Get('admin/related/:catSlug')
  findRelated(@Param('catSlug') catSlug: string): Promise<Product[]> {
    return this.productsService.findRelated(catSlug);
  }

  @Get('seller/:slug')
  findSellerTables(
    @Param('slug') slug: string,
    @Query() query: ListQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<SellerProductTables> {
    assertSelfOrAdmin(user, { slug });
    return this.productsService.findSellerTables(slug, query);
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
