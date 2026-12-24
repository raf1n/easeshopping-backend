import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { notNegative, oneOf } from '../../../../database/checks';
import { numericTransformer } from '../../../../database/numeric.transformer';
import { User } from '../../../accounts/users/entities/user.entity';
import { Order } from '../../orders/entities/order.entity';

/**
 * `needs_review` is money for an order that was closed or already paid.
 * An admin then refunds it, or resolves it in another way.
 */
export const PAYMENT_RECORD_STATUSES = ['paid', 'needs_review', 'refunded', 'resolved'] as const;
export type PaymentRecordStatus = (typeof PAYMENT_RECORD_STATUSES)[number];

@Check('payments_status', oneOf('status', PAYMENT_RECORD_STATUSES))
@Check('payments_money', notNegative('amount'))
@Entity('payments')
export class Payment extends BaseEntity {
  @Index()
  @Column({ nullable: true })
  orderSlug: string;

  @ManyToOne(() => Order, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'order_slug', referencedColumnName: 'slug' })
  order?: Order;

  @Index()
  @Column({ nullable: true })
  userSlug: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_slug', referencedColumnName: 'slug' })
  user?: User;

  @Column()
  paymentMethod: string;

  @Index()
  @Column()
  transactionId: string;

  /** The gateway's own reference. Unique, so a repeated callback is recorded once. */
  @Column({ unique: true, nullable: true })
  valId: string;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  amount: number;

  @Column()
  currency: string;

  @Index()
  @Column({ type: 'varchar' })
  status: PaymentRecordStatus;
}
