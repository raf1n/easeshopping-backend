import type { Coupon } from '../../coupons/entities/coupon.entity';

export interface PricedLine {
  priceCents: number;
  /** Zero when the product has no offer. */
  offerPriceCents: number;
  quantity: number;
}

export interface OrderPrice {
  subTotalCents: number;
  discountCents: number;
  totalCents: number;
}

/** Money is added up in whole cents, because decimals such as 0.1 + 0.2 are not exact. */
export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function unitPriceCents({ priceCents, offerPriceCents }: Omit<PricedLine, 'quantity'>): number {
  return offerPriceCents > 0 ? offerPriceCents : priceCents;
}

export function priceOrder(
  lines: PricedLine[],
  coupon: Pick<Coupon, 'discount'> | null,
  shippingCents: number,
): OrderPrice {
  const subTotalCents = lines.reduce((sum, line) => sum + unitPriceCents(line) * line.quantity, 0);
  const discountCents = coupon ? discountOn(subTotalCents, coupon) : 0;
  return { subTotalCents, discountCents, totalCents: subTotalCents - discountCents + shippingCents };
}

function discountOn(subTotalCents: number, { discount }: Pick<Coupon, 'discount'>): number {
  const cents =
    discount.role === 'percent'
      ? Math.round((subTotalCents * discount.value) / 100)
      : toCents(discount.value);
  return Math.min(cents, subTotalCents);
}
