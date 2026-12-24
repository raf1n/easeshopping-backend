import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, type EntityManager } from 'typeorm';
import type { ListQueryDto } from '../../common/dto/list-query.dto';
import { applySearch, applySort } from '../../common/utils/list-query';
import { endOfShopDay } from '../../common/utils/shop-day';
import { uniqueSlug } from '../../common/utils/unique-slug';
import type { CreateCouponDto, UpdateCouponDto } from './dto/coupon.dto';
import { Coupon, type CouponDiscount } from './entities/coupon.entity';

@Injectable()
export class CouponsService {
  constructor(@InjectRepository(Coupon) private readonly coupons: Repository<Coupon>) {}

  findForAdmin(query: ListQueryDto): Promise<Coupon[]> {
    const qb = this.coupons.createQueryBuilder('coupon');
    applySearch(qb, 'coupon.name', query.search);
    return applySort(qb, query).getMany();
  }

  findOne(slug: string): Promise<Coupon | null> {
    return this.coupons.findOneBy({ slug });
  }

  findByCode(code: string): Promise<Coupon | null> {
    return this.coupons.findOneBy({ code });
  }

  async create(dto: CreateCouponDto): Promise<Coupon> {
    assertPossibleDiscount(dto.discount);
    return this.coupons.save({ ...dto, slug: uniqueSlug(dto.name) });
  }

  async update(slug: string, dto: UpdateCouponDto): Promise<Coupon> {
    if (dto.discount) assertPossibleDiscount(dto.discount);
    const coupon = await this.coupons.findOneByOrFail({ slug });
    return this.coupons.save(this.coupons.merge(coupon, dto));
  }

  async remove(slug: string): Promise<Coupon> {
    const coupon = await this.coupons.findOneByOrFail({ slug });
    await this.coupons.delete({ slug });
    return coupon;
  }

  /**
   * Finds a coupon that an order of this size may use.
   * Locks it until the transaction ends, so that two orders cannot take its last use.
   */
  async findUsable(code: string, subtotalCents: number, manager: EntityManager): Promise<Coupon> {
    const coupon = await manager.findOne(Coupon, { where: { code }, lock: { mode: 'pessimistic_write' } });
    const isUsable =
      coupon?.status === 'active' &&
      coupon.applyQty < coupon.itemsNumber &&
      subtotalCents >= Math.round(coupon.minimumPurchase * 100) &&
      !isExpired(coupon.expiredDate);
    if (!isUsable) throw new ConflictException('Coupon is not valid for this order');
    return coupon;
  }
}

function assertPossibleDiscount({ role, value }: CouponDiscount) {
  if (role === 'percent' && value > 100) {
    throw new BadRequestException('A discount cannot be more than 100 percent');
  }
}

/** A coupon works until the end of its last day. */
function isExpired(lastDay: string): boolean {
  return endOfShopDay(new Date(lastDay)).getTime() <= Date.now();
}
