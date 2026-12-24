import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { numericTransformer } from '../../../../database/numeric.transformer';
import { User, UserAddress } from '../../../accounts/users/entities/user.entity';
import { OrderItem } from './order-item.entity';

export const ORDER_STATUSES = [
  'pending',
  'in_progress',
  'delivered',
  'completed',
  'declined',
  'cancelled',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Final statuses. The order's stock has gone back to the shop. */
export const CLOSED_STATUSES = ['declined', 'cancelled'] as const;
export type ClosedStatus = (typeof CLOSED_STATUSES)[number];

export const PAYMENT_STATUSES = ['pending', 'success'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ['ssl', 'cod', 'bKash'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

@Entity('orders')
export class Order extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Index()
  @Column()
  userSlug: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_slug', referencedColumnName: 'slug' })
  userData?: User;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: ['insert'] })
  items?: OrderItem[];

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  subTotal: number;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  discount: number;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  shippingCost: number;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  total: number;

  @Column({ nullable: true })
  couponSlug: string;

  @Column({ type: 'varchar' })
  paymentMethod: PaymentMethod;

  @Column({ unique: true })
  transactionId: string;

  @Index()
  @Column({ type: 'varchar', default: 'pending' })
  orderStatus: OrderStatus;

  @Column({ type: 'varchar', default: 'pending' })
  paymentStatus: PaymentStatus;

  @Column({ type: 'jsonb' })
  address: UserAddress;

  /** True once a declined or cancelled order has returned its stock. */
  @Column({ default: false })
  stockReleased: boolean;
}
