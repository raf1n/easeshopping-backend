import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Roles } from '../../common/decorators/access.decorators';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { MessageResponse } from '../../common/dto/message-response.dto';
import { CouponsService } from './coupons.service';
import { CreateCouponDto, UpdateCouponDto } from './dto/coupon.dto';
import { Coupon } from './entities/coupon.entity';

@Controller('coupon')
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  /** Any signed-in customer can look up a code at checkout. */
  @Get('apply/couponCode')
  findByCode(@Query('code') code = ''): Promise<Coupon | null> {
    return this.couponsService.findByCode(code);
  }

  @Roles('admin')
  @Get('admin')
  findForAdmin(@Query() query: ListQueryDto): Promise<Coupon[]> {
    return this.couponsService.findForAdmin(query);
  }

  @Roles('admin')
  @Get(':slug')
  findOne(@Param('slug') slug: string): Promise<Coupon | null> {
    return this.couponsService.findOne(slug);
  }

  @Roles('admin')
  @Post()
  async create(@Body() dto: CreateCouponDto): Promise<MessageResponse> {
    await this.couponsService.create(dto);
    return { message: 'Success' };
  }

  @Roles('admin')
  @Patch(':slug')
  update(@Param('slug') slug: string, @Body() dto: UpdateCouponDto): Promise<Coupon> {
    return this.couponsService.update(slug, dto);
  }

  @Roles('admin')
  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<Coupon> {
    return this.couponsService.remove(slug);
  }
}
