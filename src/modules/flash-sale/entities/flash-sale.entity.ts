import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { Product } from '../../products/entities/product.entity';

/** Holds both the products on sale and, in rows with a `name`, the banner content. */
@Entity('flash_sales')
export class FlashSale extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column({ unique: true, nullable: true })
  name: string;

  @Column({ unique: true, nullable: true })
  product_slug: string;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_slug', referencedColumnName: 'slug' })
  productsData?: Product;

  @Column({ nullable: true })
  status: string;

  @Column({ nullable: true })
  imageHome: string;

  @Column({ nullable: true })
  imageFlash: string;

  @Column({ nullable: true })
  time: string;

  @Column({ nullable: true })
  title: string;

  @Column({ nullable: true })
  offer: string;

  @Column({ nullable: true })
  sale_status: string;
}
