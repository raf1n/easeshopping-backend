import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { Category } from '../../../catalog/categories/entities/category.entity';

@Entity('featured_categories')
export class FeaturedCategory extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column()
  catName: string;

  @Index()
  @Column()
  catSlug: string;

  @ManyToOne(() => Category, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cat_slug', referencedColumnName: 'catSlug' })
  categoriesData?: Category;

  @Column({ nullable: true })
  image: string;
}
