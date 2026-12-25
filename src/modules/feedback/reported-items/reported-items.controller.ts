import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
import { Roles } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { PagedQueryDto } from '../../../common/dto/list-query.dto';
import { assertSelfOrAdmin } from '../../../common/utils/ownership';
import { CreateReportedItemDto, ReportedItemDetails, ReportedItemPage } from './dto/reported-item.dto';
import { ReportedItem } from './entities/reported-item.entity';
import { ReportedItemsService } from './reported-items.service';

@Controller('reporteditems')
export class ReportedItemsController {
  constructor(private readonly reportedItemsService: ReportedItemsService) {}

  @Post()
  create(@Body() dto: CreateReportedItemDto, @CurrentUser() user: AuthUser): Promise<ReportedItem> {
    return this.reportedItemsService.create(dto, user);
  }

  @Roles('admin')
  @Get('findAllForAdmin')
  findForAdmin(@Query() query: PagedQueryDto): Promise<ReportedItemPage> {
    return this.reportedItemsService.findForManagement(query);
  }

  @Roles('seller', 'admin')
  @Get('findAllForSeller/:sellerSlug')
  findForSeller(
    @Param('sellerSlug') sellerSlug: string,
    @Query() query: PagedQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<ReportedItemPage> {
    assertSelfOrAdmin(user, { slug: sellerSlug });
    return this.reportedItemsService.findForManagement(query, sellerSlug);
  }

  @Roles('seller', 'admin')
  @Get(':slug')
  findOne(@Param('slug') slug: string, @CurrentUser() user: AuthUser): Promise<ReportedItemDetails> {
    return this.reportedItemsService.findOne(slug, user);
  }

  @Roles('admin')
  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<ReportedItem> {
    return this.reportedItemsService.remove(slug);
  }
}
