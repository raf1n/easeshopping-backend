import { Check, Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { oneOf } from '../../../../database/checks';
import { STATUSES, type Status } from '../../../../common/status';

@Check('brands_status', oneOf('status', STATUSES))
@Entity('brands')
export class Brand extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  logo: string;

  @Column({ type: 'varchar', default: 'active' })
  status: Status;
}
