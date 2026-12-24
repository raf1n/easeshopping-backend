import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { Category } from '../../categories/entities/category.entity';

@Entity('featured_categories')
export class FeaturedCategory extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column()
  cat_name: string;

  @Index()
  @Column()
  cat_slug: string;

  @ManyToOne(() => Category, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cat_slug', referencedColumnName: 'cat_slug' })
  categoriesData?: Category;

  @Column({ nullable: true })
  image: string;
}
