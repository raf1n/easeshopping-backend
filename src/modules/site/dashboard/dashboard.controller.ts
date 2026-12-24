import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../../../common/decorators/access.decorators';
import { ListQueryDto } from '../../../common/dto/list-query.dto';
import { DashboardService } from './dashboard.service';
import { DashboardSummary } from './dto/dashboard.dto';

@Roles('admin')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  /** The search and sorting apply to today's orders. */
  @Get()
  getSummary(@Query() query: ListQueryDto): Promise<DashboardSummary> {
    return this.dashboardService.getSummary(query);
  }
}
