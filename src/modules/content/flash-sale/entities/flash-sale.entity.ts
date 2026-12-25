import { Check, Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { oneOf } from '../../../../database/checks';
import { STATUSES, type Status } from '../../../../common/status';
import { Product } from '../../../catalog/products/entities/product.entity';

/** The row that holds the flash sale banner. The misspelling is what both frontends use. */
export const FLASH_SALE_BANNER = 'flashcontnet';

/** Holds both the products on sale and, in rows with a `name`, the banner content. */
@Check('flash_sales_status', oneOf('status', STATUSES))
@Entity('flash_sales')
export class FlashSale extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column({ unique: true, nullable: true })
  name: string;

  @Column({ unique: true, nullable: true })
  productSlug: string;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_slug', referencedColumnName: 'slug' })
  productsData?: Product;

  @Column({ type: 'varchar', nullable: true })
  status: Status;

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
}
