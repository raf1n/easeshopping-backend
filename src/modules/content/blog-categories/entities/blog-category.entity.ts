import { Check, Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { oneOf } from '../../../../database/checks';
import { STATUSES, type Status } from '../../../../common/status';

@Check('blog_categories_status', oneOf('status', STATUSES))
@Entity('blog_categories')
export class BlogCategory extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column()
  name: string;

  @Column({ type: 'varchar', default: 'active' })
  status: Status;
}
