import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { lowerCaseTransformer } from '../../../../database/lower-case.transformer';

@Entity('subscribers')
export class Subscriber extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column({ unique: true, transformer: lowerCaseTransformer })
  email: string;

  @Column({ default: false })
  verified: boolean;

  @Column({ nullable: true })
  userSlug: string;
}
