import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Roles } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import {
  ApplicationsQueryDto,
  ApplyAsSellerDto,
  DecideApplicationDto,
  SellerApplicationPage,
} from './dto/seller-application.dto';
import { SellerApplication } from './entities/seller-application.entity';
import { SellerApplicationsService } from './seller-applications.service';

@Controller('seller-applications')
export class SellerApplicationsController {
  constructor(private readonly applicationsService: SellerApplicationsService) {}

  @Roles('buyer')
  @Post()
  apply(@Body() dto: ApplyAsSellerDto, @CurrentUser() user: AuthUser): Promise<SellerApplication> {
    return this.applicationsService.apply(dto, user);
  }

  /** Null when the customer never applied. */
  @Get('mine')
  findMine(@CurrentUser() user: AuthUser): Promise<SellerApplication | null> {
    return this.applicationsService.findByCustomer(user.slug);
  }

  @Roles('admin')
  @Get()
  findForAdmin(@Query() query: ApplicationsQueryDto): Promise<SellerApplicationPage> {
    return this.applicationsService.findForAdmin(query);
  }

  @Roles('admin')
  @Patch(':slug')
  decide(@Param('slug') slug: string, @Body() dto: DecideApplicationDto): Promise<SellerApplication> {
    return this.applicationsService.decide(slug, dto);
  }
}
