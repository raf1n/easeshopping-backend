import { Body, Controller, Get, Post } from '@nestjs/common';
import { Roles } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { CreateWithdrawDto } from './dto/create-withdraw.dto';
import { Withdraw } from './entities/withdraw.entity';
import { WithdrawsService } from './withdraws.service';

@Controller('withdraws')
export class WithdrawsController {
  constructor(private readonly withdrawsService: WithdrawsService) {}

  @Roles('seller')
  @Post()
  create(@Body() dto: CreateWithdrawDto, @CurrentUser() seller: AuthUser): Promise<Withdraw> {
    return this.withdrawsService.create(dto, seller);
  }

  @Roles('seller', 'admin')
  @Get()
  findAll(@CurrentUser() user: AuthUser): Promise<Withdraw[]> {
    return this.withdrawsService.findAll(user);
  }
}
