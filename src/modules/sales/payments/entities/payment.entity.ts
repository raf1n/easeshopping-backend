import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { numericTransformer } from '../../../../database/numeric.transformer';
import { Order } from '../../orders/entities/order.entity';

export type PaymentRecordStatus = 'paid' | 'needs_review';

@Entity('payments')
export class Payment extends BaseEntity {
  @Index()
  @Column({ nullable: true })
  orderSlug: string;

  @ManyToOne(() => Order, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'order_slug', referencedColumnName: 'slug' })
  order?: Order;

  @Column({ nullable: true })
  userSlug: string;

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

  @Column({ type: 'varchar' })
  status: PaymentRecordStatus;

  @Column({ nullable: true })
  note: string;
}
