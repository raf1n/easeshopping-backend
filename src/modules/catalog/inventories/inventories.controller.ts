import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { Roles } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { PagedQueryDto } from '../../../common/dto/list-query.dto';
import { assertSelfOrAdmin } from '../../../common/utils/ownership';
import { CreateInventoryDto } from './dto/create-inventory.dto';
import { ProductStockHistory, ProductStockReportPage } from './dto/inventory-response.dto';
import { Inventory } from './entities/inventory.entity';
import { InventoriesService } from './inventories.service';

@Roles('seller', 'admin')
@Controller()
export class InventoriesController {
  constructor(private readonly inventoriesService: InventoriesService) {}

  @Post('inventories')
  addStock(@Body() dto: CreateInventoryDto, @CurrentUser() user: AuthUser): Promise<Inventory> {
    return this.inventoriesService.addStock(dto, user);
  }

  @Delete('inventories/:slug')
  removeStock(@Param('slug') slug: string, @CurrentUser() user: AuthUser): Promise<Inventory> {
    return this.inventoriesService.removeStock(slug, user);
  }

  @Roles('admin')
  @Get('products/admin/get-inventories')
  findAdminReport(@Query() query: PagedQueryDto): Promise<ProductStockReportPage> {
    return this.inventoriesService.findReport(query);
  }

  @Get('products/seller/get-inventories/:slug')
  findSellerReport(
    @Param('slug') slug: string,
    @Query() query: PagedQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ProductStockReportPage> {
    assertSelfOrAdmin(user, { slug });
    return this.inventoriesService.findReport(query, slug);
  }

  @Get('products/get-inventory/:slug')
  findHistory(@Param('slug') slug: string, @CurrentUser() user: AuthUser): Promise<ProductStockHistory> {
    return this.inventoriesService.findHistory(slug, user);
  }
}
