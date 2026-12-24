import { Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { Product } from '../../products/entities/product.entity';
import { User } from '../../users/entities/user.entity';

@Unique(['user_slug', 'product_slug'])
@Entity('wishlist_items')
export class WishlistItem extends BaseEntity {
  @Column({ unique: true })
  wishlist_slug: string;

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
  product?: Product;
}
