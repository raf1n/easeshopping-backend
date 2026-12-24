import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';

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

  @Column({ default: 'active' })
  status: string;
}
