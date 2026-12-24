import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { Product } from '../../../catalog/products/entities/product.entity';
import { User } from '../../../accounts/users/entities/user.entity';

@Unique(['userSlug', 'productSlug'])
@Entity('wishlist_items')
export class WishlistItem extends BaseEntity {
  @Column({ unique: true })
  wishlistSlug: string;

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
}
