import { Check, Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { oneOf } from '../../../../database/checks';
import { STATUSES, type Status } from '../../../../common/status';

@Check('sliders_status', oneOf('status', STATUSES))
@Entity('sliders')
export class Slider extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column({ nullable: true })
  image: string;

  @Column({ nullable: true })
  badge: string;

  @Column({ nullable: true })
  titleOne: string;

  @Column({ nullable: true })
  titleTwo: string;

  @Column({ nullable: true })
  productLink: string;

  @Column({ type: 'int', default: 0 })
  serial: number;

  @Column({ type: 'varchar', default: 'active' })
  status: Status;
}
