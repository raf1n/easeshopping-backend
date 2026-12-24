import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { Product } from '../../products/entities/product.entity';

export type StockMovement = 'stockIn' | 'stockOut';

@Check('inventories_quantity_positive', 'quantity > 0')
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
