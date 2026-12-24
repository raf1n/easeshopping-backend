import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { Category } from '../../categories/entities/category.entity';

@Entity('sub_categories')
export class SubCategory extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Index()
  @Column()
  cat_slug: string;

  @ManyToOne(() => Category, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'cat_slug', referencedColumnName: 'cat_slug' })
  category?: Category;

  @Column()
  subcat_name: string;

  @Column({ default: 'active' })
  subcat_status: string;
}
