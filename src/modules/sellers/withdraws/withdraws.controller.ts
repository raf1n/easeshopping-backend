import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Roles } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import {
  CreateWithdrawDto,
  DecideWithdrawDto,
  SellerBalance,
  WithdrawPage,
  WithdrawsQueryDto,
} from './dto/withdraw.dto';
import { Withdraw } from './entities/withdraw.entity';
import { WithdrawsService } from './withdraws.service';

@Controller('withdraws')
export class WithdrawsController {
  constructor(private readonly withdrawsService: WithdrawsService) {}

  @Roles('seller')
  @Post()
  create(@Body() dto: CreateWithdrawDto, @CurrentUser() seller: AuthUser): Promise<Withdraw> {
    return this.withdrawsService.create(dto, seller.slug);
  }

  /** Admins see every withdrawal, and sellers see their own. */
  @Roles('seller', 'admin')
  @Get()
  findAll(@Query() query: WithdrawsQueryDto, @CurrentUser() user: AuthUser): Promise<WithdrawPage> {
    return this.withdrawsService.findAll(query, user.role === 'admin' ? undefined : user.slug);
  }

  @Roles('seller')
  @Get('balance')
  findBalance(@CurrentUser() seller: AuthUser): Promise<SellerBalance> {
    return this.withdrawsService.findBalance(seller.slug);
  }

  @Roles('admin')
  @Patch(':slug')
  decide(@Param('slug') slug: string, @Body() { status }: DecideWithdrawDto): Promise<Withdraw> {
    return this.withdrawsService.decide(slug, status);
  }
}
