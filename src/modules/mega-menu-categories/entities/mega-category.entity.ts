import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { Category } from '../../categories/entities/category.entity';

export class MegaSubCategory {
  [key: string]: unknown;
}

@Entity('mega_categories')
export class MegaCategory extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column({ nullable: true })
  catName: string;

  @Index()
  @Column()
  catSlug: string;

  @ManyToOne(() => Category, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cat_slug', referencedColumnName: 'catSlug' })
  category?: Category;

  @Column({ type: 'int', default: 0 })
  serial: number;

  @Column({ type: 'jsonb', default: [] })
  subCatList: MegaSubCategory[];

  @Column({ default: 'active' })
  status: string;
}
