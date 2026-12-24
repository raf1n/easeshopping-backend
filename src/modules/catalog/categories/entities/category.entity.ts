import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import type { Status } from '../../../../common/status';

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
