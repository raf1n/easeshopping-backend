import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { numericTransformer } from '../../../database/numeric.transformer';

export class CouponDiscount {
  role: 'amount' | 'percent';
  value: number;
}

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
  items_number: number;

  /** How many orders have used it. */
  @Column({ type: 'int', default: 0 })
  apply_qty: number;

  @Column()
  expired_date: string;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer, default: 0 })
  minimum_purchase: number;

  @Column({ default: 'active' })
  status: string;
}
