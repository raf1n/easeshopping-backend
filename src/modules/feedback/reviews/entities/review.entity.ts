import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { oneOf } from '../../../../database/checks';
import { STATUSES, type Status } from '../../../../common/status';
import { Order } from '../../../sales/orders/entities/order.entity';
import { Product } from '../../../catalog/products/entities/product.entity';
import { User } from '../../../accounts/users/entities/user.entity';

@Unique(['orderSlug', 'productSlug'])
@Check('reviews_rating_range', 'rating BETWEEN 1 AND 5')
@Check('reviews_status', oneOf('status', STATUSES))
@Entity('reviews')
export class Review extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Index()
  @Column({ nullable: true })
  orderSlug: string;

  @ManyToOne(() => Order, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'order_slug', referencedColumnName: 'slug' })
  order?: Order;

  @Index()
  @Column()
  userSlug: string;

  /** An account with reviews stays, because its ratings are part of the product's and the shop's. */
  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_slug', referencedColumnName: 'slug' })
  user?: User;

  @Index()
  @Column()
  productSlug: string;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_slug', referencedColumnName: 'slug' })
  reviewProducts?: Product;

  @Index()
  @Column({ nullable: true })
  sellerSlug: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'seller_slug', referencedColumnName: 'slug' })
  seller?: User;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  message: string;

  @Column({ type: 'int' })
  rating: number;

  @Column({ type: 'varchar', default: 'active' })
  status: Status;
}
