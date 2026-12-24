import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';

@Entity('seo')
export class Seo extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column({ unique: true })
  topic: string;

  @Column({ nullable: true })
  seo_title: string;

  @Column({ nullable: true })
  seo_description: string;
}
