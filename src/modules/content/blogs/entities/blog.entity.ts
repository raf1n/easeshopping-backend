import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import type { Status } from '../../../../common/status';
import { BlogCategory } from '../../blog-categories/entities/blog-category.entity';

@Entity('blogs')
export class Blog extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column()
  title: string;

  @Index()
  @Column({ nullable: true })
  categorySlug: string;

  @ManyToOne(() => BlogCategory, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'category_slug', referencedColumnName: 'slug' })
  blogCategory?: BlogCategory;

  @Column({ nullable: true })
  category: string;

  @Column({ nullable: true })
  imageURL: string;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  longDescription: string;

  @Column({ nullable: true })
  isShowHomepage: string;

  @Column({ type: 'varchar', default: 'active' })
  status: Status;

  @Column({ nullable: true })
  seoTitle: string;

  @Column({ nullable: true })
  seoDescription: string;

  @Column({ nullable: true })
  postBy: string;
}
