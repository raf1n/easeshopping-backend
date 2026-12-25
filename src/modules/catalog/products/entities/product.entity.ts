import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { notNegative, oneOf } from '../../../../database/checks';
import { STATUSES, type Status } from '../../../../common/status';
import { numericTransformer } from '../../../../database/numeric.transformer';
import { Brand } from '../../brands/entities/brand.entity';
import { Category } from '../../categories/entities/category.entity';
import { SubCategory } from '../../sub-categories/entities/sub-category.entity';
import { User } from '../../../accounts/users/entities/user.entity';

export const APPROVAL_STATUSES = ['pending', 'approved'] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];
export const PRODUCT_OWNERS = ['admin', 'seller'] as const;
export type ProductOwner = (typeof PRODUCT_OWNERS)[number];

/** What customers may see and buy. */
export const VISIBLE_PRODUCT = {
  status: 'active',
  approvalStatus: 'approved',
  isSellerBlocked: false,
} as const;

@Check('products_stock_not_negative', 'stock >= 0')
@Check('products_status', oneOf('status', STATUSES))
@Check('products_approval_status', oneOf('approval_status', APPROVAL_STATUSES))
@Check('products_added_by', oneOf('added_by', PRODUCT_OWNERS))
@Check('products_money', notNegative('price', 'offer_price'))
@Entity('products')
export class Product extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  /** The migrations create this index, because TypeORM cannot describe it. It serves searches inside names. */
  @Index('products_name_search', { synchronize: false })
  @Column()
  productName: string;

  @Index()
  @Column()
  catSlug: string;

  @ManyToOne(() => Category, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'cat_slug', referencedColumnName: 'catSlug' })
  category?: Category;

  @Index()
  @Column({ nullable: true })
  subCatSlug: string;

  @ManyToOne(() => SubCategory, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'sub_cat_slug', referencedColumnName: 'slug' })
  subCategory?: SubCategory;

  @Index()
  @Column({ nullable: true })
  brandSlug: string;

  @ManyToOne(() => Brand, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'brand_slug', referencedColumnName: 'slug' })
  brand?: Brand;

  @Index()
  @Column({ nullable: true })
  sellerSlug: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'seller_slug', referencedColumnName: 'slug' })
  seller?: User;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  price: number;

  @Column({ type: 'numeric', precision: 12, scale: 2, nullable: true, transformer: numericTransformer })
  offerPrice: number;

  @Column({ type: 'int', default: 0 })
  stock: number;

  @Column({ type: 'float', nullable: true })
  weight: number;

  @Column()
  description: string;

  @Column({ type: 'jsonb', default: [] })
  imageURL: string[];

  @Column({ nullable: true })
  seoTitle: string;

  @Column({ nullable: true })
  seoDescription: string;

  @Column({ default: false })
  isTopProduct: boolean;

  @Column({ default: false })
  isNewArrival: boolean;

  @Column({ default: false })
  isBestProduct: boolean;

  @Column({ default: false })
  isFeatured: boolean;

  @Column({ default: false })
  isPopular: boolean;

  @Index()
  @Column({ type: 'varchar', default: 'active' })
  status: Status;

  @Column({ type: 'varchar', default: 'pending' })
  approvalStatus: ApprovalStatus;

  /** Takes the products of a blocked seller off the shop, without losing their own `status`. */
  @Column({ default: false })
  isSellerBlocked: boolean;

  @Column({ type: 'varchar', default: 'admin' })
  addedBy: ProductOwner;

  @Column({ type: 'float', default: 0 })
  rating: number;
}
