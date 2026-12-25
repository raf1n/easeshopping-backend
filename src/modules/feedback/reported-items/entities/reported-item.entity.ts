import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { Product } from '../../../catalog/products/entities/product.entity';
import { User } from '../../../accounts/users/entities/user.entity';

@Entity('reported_items')
export class ReportedItem extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Index()
  @Column()
  productSlug: string;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_slug', referencedColumnName: 'slug' })
  reportedProducts?: Product;

  @Index()
  @Column()
  userSlug: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_slug', referencedColumnName: 'slug' })
  user?: User;

  @Column({ nullable: true })
  title: string;

  @Column({ nullable: true })
  note: string;
}
