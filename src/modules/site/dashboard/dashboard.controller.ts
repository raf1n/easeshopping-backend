import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { PagedQueryDto } from '../../../common/dto/list-query.dto';
import { DashboardService } from './dashboard.service';
import { DashboardSummary, SellerSummary } from './dto/dashboard.dto';

@Roles('admin')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  /** The search, sorting and page apply to today's orders. */
  @Get()
  getSummary(@Query() query: PagedQueryDto): Promise<DashboardSummary> {
    return this.dashboardService.getSummary(query);
  }

  @Roles('seller')
  @Get('seller')
  getSellerSummary(@CurrentUser() seller: AuthUser): Promise<SellerSummary> {
    return this.dashboardService.getSellerSummary(seller.slug);
  }
}
