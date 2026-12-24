import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { oneOf } from '../../../../database/checks';
import { STATUSES, type Status } from '../../../../common/status';
import { Category } from '../../../catalog/categories/entities/category.entity';

/** A choice in the admin form's subcategory list. */
export class MegaSubCategory {
  label: string;

  /** The subcategory's slug. */
  value: string;
}

@Check('mega_categories_status', oneOf('status', STATUSES))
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
  categoriesData?: Category;

  @Column({ type: 'int', default: 0 })
  serial: number;

  @Column({ type: 'jsonb', default: [] })
  subCatList: MegaSubCategory[];

  @Column({ type: 'varchar', default: 'active' })
  status: Status;
}
