import type { CouponDiscount } from '../../coupons/entities/coupon.entity';
import { priceOrder } from './pricing';

const line = (priceCents: number, quantity = 1) => ({ priceCents, offerPriceCents: 0, quantity });
const coupon = (role: CouponDiscount['role'], value: number) => ({ discount: { role, value } });

describe('priceOrder', () => {
  it('uses the offer price when it is above zero', () => {
    const lines = [{ priceCents: 1000, offerPriceCents: 800, quantity: 2 }, line(500)];
    expect(priceOrder(lines, null, 5000)).toEqual({
      subTotalCents: 2100,
      discountCents: 0,
      totalCents: 7100,
    });
  });

  it('rounds percentages to whole cents', () => {
    expect(priceOrder([line(999)], coupon('percent', 33), 0).discountCents).toBe(330);
  });

  it('never discounts more than the products cost', () => {
    expect(priceOrder([line(500)], coupon('amount', 99), 1000)).toEqual({
      subTotalCents: 500,
      discountCents: 500,
      totalCents: 1000,
    });
  });
});
