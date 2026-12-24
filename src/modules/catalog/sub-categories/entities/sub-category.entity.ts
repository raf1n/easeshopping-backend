import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import type { Status } from '../../../../common/status';
import { Category } from '../../categories/entities/category.entity';

@Entity('sub_categories')
export class SubCategory extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Index()
  @Column()
  catSlug: string;

  @ManyToOne(() => Category, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'cat_slug', referencedColumnName: 'catSlug' })
  category?: Category;

  @Column()
  subcatName: string;

  @Column({ type: 'varchar', default: 'active' })
  subcatStatus: Status;
}
