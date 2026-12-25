import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { Product } from '../../../catalog/products/entities/product.entity';
import { User } from '../../../accounts/users/entities/user.entity';

@Unique(['userSlug', 'productSlug'])
@Check('cart_items_quantity_positive', 'quantity > 0')
@Entity('cart_items')
export class CartItem extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column()
  userSlug: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_slug', referencedColumnName: 'slug' })
  user?: User;

  @Index()
  @Column()
  productSlug: string;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_slug', referencedColumnName: 'slug' })
  product?: Product;

  @Column({ type: 'int', default: 1 })
  quantity: number;
}
