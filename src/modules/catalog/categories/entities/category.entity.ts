import { Check, Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { oneOf } from '../../../../database/checks';
import { STATUSES, type Status } from '../../../../common/status';

@Check('categories_status', oneOf('cat_status', STATUSES))
@Entity('categories')
export class Category extends BaseEntity {
  @Column({ unique: true })
  catSlug: string;

  @Column()
  catName: string;

  @Column({ nullable: true })
  catImage: string;

  @Column({ type: 'varchar', default: 'active' })
  catStatus: Status;
}
