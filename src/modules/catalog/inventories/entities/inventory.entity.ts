import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { oneOf } from '../../../../database/checks';
import { Product } from '../../products/entities/product.entity';

export const STOCK_MOVEMENTS = ['stockIn', 'stockOut'] as const;
export type StockMovement = (typeof STOCK_MOVEMENTS)[number];

@Check('inventories_quantity_positive', 'quantity > 0')
@Check('inventories_type', oneOf('type', STOCK_MOVEMENTS))
@Entity('inventories')
export class Inventory extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Index()
  @Column()
  productSlug: string;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_slug', referencedColumnName: 'slug' })
  product?: Product;

  @Column({ type: 'int' })
  quantity: number;

  @Column({ type: 'varchar' })
  type: StockMovement;
}
