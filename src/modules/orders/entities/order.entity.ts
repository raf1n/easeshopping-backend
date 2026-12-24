import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { numericTransformer } from '../../../database/numeric.transformer';
import { User, UserAddress } from '../../users/entities/user.entity';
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

export const PAYMENT_METHODS = ['ssl', 'cod', 'bKash'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

@Entity('orders')
export class Order extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Index()
  @Column()
  user_slug: string;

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
  coupon_slug: string;

  @Column({ type: 'varchar' })
  payment_method: PaymentMethod;

  @Column({ unique: true })
  transaction_id: string;

  @Index()
  @Column({ type: 'varchar', default: 'pending' })
  order_status: OrderStatus;

  @Column({ default: 'pending' })
  payment_status: string;

  @Column({ type: 'jsonb' })
  address: UserAddress;

  /** True once a declined or cancelled order has returned its stock. */
  @Column({ default: false })
  stock_released: boolean;
}
