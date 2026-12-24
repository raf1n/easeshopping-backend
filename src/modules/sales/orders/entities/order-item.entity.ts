import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { numericTransformer } from '../../../../database/numeric.transformer';
import { Product } from '../../../catalog/products/entities/product.entity';
import { Order } from './order.entity';

/** The product as it was when it was ordered. */
export type ProductSnapshot = Omit<Product, 'category' | 'subCategory' | 'brand' | 'seller'>;

@Check('order_items_quantity_positive', 'quantity > 0')
@Entity('order_items')
export class OrderItem extends BaseEntity {
  @Index()
  @Column()
  orderSlug: string;

  @ManyToOne(() => Order, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_slug', referencedColumnName: 'slug' })
  order?: Order;

  @Index()
  @Column({ nullable: true })
  productSlug: string;

  @ManyToOne(() => Product, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'product_slug', referencedColumnName: 'slug' })
  product?: Product;

  @Index()
  @Column({ nullable: true })
  sellerSlug: string;

  @Column({ type: 'int' })
  quantity: number;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  unitPrice: number;

  @Column({ type: 'jsonb' })
  snapshot: ProductSnapshot;
}
