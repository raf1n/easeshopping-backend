import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { User } from '../../../accounts/users/entities/user.entity';
import { lowerCaseTransformer } from '../../../../database/lower-case.transformer';

@Entity('subscribers')
export class Subscriber extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column({ unique: true, transformer: lowerCaseTransformer })
  email: string;

  @Column({ default: false })
  verified: boolean;

  @Index()
  @Column({ nullable: true })
  userSlug: string;

  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'user_slug', referencedColumnName: 'slug' })
  user?: User;
}
