import { Check, Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { oneOf } from '../../../../database/checks';
import { STATUSES, type Status } from '../../../../common/status';

/** The banner places on the home page, by the name that the admin screens use. */
export const AD_PLACES = {
  sliderOne: 'Slider Banner One',
  sliderTwo: 'Slider Banner Two',
  adOne: 'Homepage Single Banner One',
  adTwo: 'Homepage Single Banner Two',
} as const;

@Check('advertisements_status', oneOf('status', STATUSES))
@Entity('advertisements')
export class Advertisement extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  /** Identifies the banner's place on the site, such as "Slider Banner One". */
  @Column({ unique: true })
  adName: string;

  @Column({ nullable: true })
  adImage: string;

  @Column({ nullable: true })
  title: string;

  @Column({ nullable: true })
  titleOne: string;

  @Column({ nullable: true })
  titleTwo: string;

  @Column({ nullable: true })
  badge: string;

  @Column({ nullable: true })
  categoryLink: string;

  @Column({ type: 'varchar', default: 'active' })
  status: Status;
}
