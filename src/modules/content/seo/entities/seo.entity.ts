import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';

@Entity('seo')
export class Seo extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column({ unique: true })
  topic: string;

  @Column({ nullable: true })
  seoTitle: string;

  @Column({ nullable: true })
  seoDescription: string;
}
