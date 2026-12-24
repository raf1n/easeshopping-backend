import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Roles } from '../../common/decorators/access.decorators';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { CreateWithdrawMethodDto, UpdateWithdrawMethodDto } from './dto/withdraw-method.dto';
import { WithdrawMethod } from './entities/withdraw-method.entity';
import { WithdrawMethodsService } from './withdraw-methods.service';

@Roles('admin')
@Controller('withdraw-methods')
export class WithdrawMethodsController {
  constructor(private readonly withdrawMethodsService: WithdrawMethodsService) {}

  @Roles('seller', 'admin')
  @Get()
  findAll(@Query() query: ListQueryDto): Promise<WithdrawMethod[]> {
    return this.withdrawMethodsService.findAll(query);
  }

  @Roles('seller', 'admin')
  @Get(':slug')
  findOne(@Param('slug') slug: string): Promise<WithdrawMethod | null> {
    return this.withdrawMethodsService.findOne(slug);
  }

  @Post()
  create(@Body() dto: CreateWithdrawMethodDto): Promise<WithdrawMethod> {
    return this.withdrawMethodsService.create(dto);
  }

  @Patch(':slug')
  update(@Param('slug') slug: string, @Body() dto: UpdateWithdrawMethodDto): Promise<WithdrawMethod> {
    return this.withdrawMethodsService.update(slug, dto);
  }

  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<WithdrawMethod> {
    return this.withdrawMethodsService.remove(slug);
  }
}
