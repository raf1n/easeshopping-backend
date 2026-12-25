import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { oneOf } from '../../../../database/checks';
import { STATUSES, type Status } from '../../../../common/status';
import { BlogCategory } from '../../blog-categories/entities/blog-category.entity';

@Check('blogs_status', oneOf('status', STATUSES))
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
  imageURL: string;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  longDescription: string;

  @Column({ default: false })
  isShowHomepage: boolean;

  @Column({ type: 'varchar', default: 'active' })
  status: Status;

  @Column({ nullable: true })
  seoTitle: string;

  @Column({ nullable: true })
  seoDescription: string;

  @Column({ nullable: true })
  postBy: string;
}
