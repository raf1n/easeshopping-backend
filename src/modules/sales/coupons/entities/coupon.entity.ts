import { Check, Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { notNegative, oneOf } from '../../../../database/checks';
import { STATUSES, type Status } from '../../../../common/status';
import { numericTransformer } from '../../../../database/numeric.transformer';

export class CouponDiscount {
  role: 'amount' | 'percent';
  value: number;
}

@Check('coupons_status', oneOf('status', STATUSES))
@Check('coupons_amounts', notNegative('items_number', 'apply_qty', 'minimum_purchase'))
@Entity('coupons')
export class Coupon extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column()
  name: string;

  @Column({ unique: true })
  code: string;

  @Column({ type: 'jsonb' })
  discount: CouponDiscount;

  /** How many orders may use this coupon. */
  @Column({ type: 'int' })
  itemsNumber: number;

  /** How many orders have used it. */
  @Column({ type: 'int', default: 0 })
  applyQty: number;

  /** The last day on which it can be used, as `YYYY-MM-DD`. */
  @Column({ type: 'date' })
  expiredDate: string;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer, default: 0 })
  minimumPurchase: number;

  @Column({ type: 'varchar', default: 'active' })
  status: Status;
}
