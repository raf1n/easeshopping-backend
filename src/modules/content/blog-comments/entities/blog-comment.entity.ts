import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { oneOf } from '../../../../database/checks';
import { STATUSES, type Status } from '../../../../common/status';
import { Blog } from '../../blogs/entities/blog.entity';
import { User } from '../../../accounts/users/entities/user.entity';

@Check('blog_comments_status', oneOf('status', STATUSES))
@Entity('blog_comments')
export class BlogComment extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Index()
  @Column()
  blogSlug: string;

  @ManyToOne(() => Blog, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'blog_slug', referencedColumnName: 'slug' })
  blog?: Blog;

  @Index()
  @Column({ nullable: true })
  userSlug: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'user_slug', referencedColumnName: 'slug' })
  user?: User;

  @Column({ nullable: true })
  name: string;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  avatar: string;

  @Column()
  comment: string;

  @Column({ type: 'varchar', default: 'active' })
  status: Status;
}
