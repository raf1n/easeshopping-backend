import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { Category } from '../../categories/entities/category.entity';

@Entity('popular_categories')
export class PopularCategory extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column({ nullable: true })
  cat_image: string;

  @Index()
  @Column()
  cat_slug: string;

  @ManyToOne(() => Category, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cat_slug', referencedColumnName: 'cat_slug' })
  categoriesData?: Category;
}
