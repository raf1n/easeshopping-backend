import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { Category } from '../../../catalog/categories/entities/category.entity';

@Entity('popular_categories')
export class PopularCategory extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column({ nullable: true })
  catImage: string;

  @Index()
  @Column()
  catSlug: string;

  @ManyToOne(() => Category, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cat_slug', referencedColumnName: 'catSlug' })
  categoriesData?: Category;
}
