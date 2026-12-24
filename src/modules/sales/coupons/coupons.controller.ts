import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Roles } from '../../../common/decorators/access.decorators';
import { ListQueryDto } from '../../../common/dto/list-query.dto';
import { CouponsService } from './coupons.service';
import { CouponCodeQueryDto, CreateCouponDto, UpdateCouponDto } from './dto/coupon.dto';
import { Coupon } from './entities/coupon.entity';

@Controller('coupon')
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  /** Any signed-in customer can look up a code at checkout. */
  @Get('apply/couponCode')
  findByCode(@Query() { code }: CouponCodeQueryDto): Promise<Coupon | null> {
    return this.couponsService.findByCode(code);
  }

  @Roles('admin')
  @Get('admin')
  findForAdmin(@Query() query: ListQueryDto): Promise<Coupon[]> {
    return this.couponsService.findForAdmin(query);
  }

  @Roles('admin')
  @Get(':slug')
  findOne(@Param('slug') slug: string): Promise<Coupon> {
    return this.couponsService.findOne(slug);
  }

  @Roles('admin')
  @Post()
  create(@Body() dto: CreateCouponDto): Promise<Coupon> {
    return this.couponsService.create(dto);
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
