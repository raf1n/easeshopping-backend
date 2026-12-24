import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import type { Status } from '../../../../common/status';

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
