import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { Order } from '../../orders/entities/order.entity';
import { Product } from '../../products/entities/product.entity';
import { User } from '../../users/entities/user.entity';

@Unique(['order_slug', 'product_slug'])
@Check('reviews_rating_range', 'rating BETWEEN 1 AND 5')
@Entity('reviews')
export class Review extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Index()
  @Column({ nullable: true })
  order_slug: string;

  @ManyToOne(() => Order, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'order_slug', referencedColumnName: 'slug' })
  order?: Order;

  @Index()
  @Column()
  user_slug: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_slug', referencedColumnName: 'slug' })
  user?: User;

  @Index()
  @Column()
  product_slug: string;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_slug', referencedColumnName: 'slug' })
  reviewProducts?: Product;

  @Index()
  @Column({ nullable: true })
  seller_slug: string;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  message: string;

  @Column({ type: 'int' })
  rating: number;

  @Column({ default: 'active' })
  status: string;
}
