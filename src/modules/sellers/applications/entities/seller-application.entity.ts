import { Check, Column, Entity, Index, JoinColumn, OneToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { oneOf } from '../../../../database/checks';
import { lowerCaseTransformer } from '../../../../database/lower-case.transformer';
import { Shop, User } from '../../../accounts/users/entities/user.entity';

export const APPLICATION_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

/**
 * A customer's request to become a seller. Approval creates the seller's account.
 * Kept apart from accounts, because nobody has proved yet that the email address is theirs.
 */
@Check('seller_applications_status', oneOf('status', APPLICATION_STATUSES))
@Entity('seller_applications')
export class SellerApplication extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  /** The customer who applied. Each customer has one application. */
  @Column({ unique: true })
  userSlug: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_slug', referencedColumnName: 'slug' })
  user?: User;

  /** The address that the seller will log in with. */
  @Column({ transformer: lowerCaseTransformer })
  email: string;

  @Column()
  fullName: string;

  @Column()
  phone: string;

  @Column({ nullable: true })
  avatar: string;

  @Column({ type: 'jsonb' })
  shop: Shop;

  @Index()
  @Column({ type: 'varchar', default: 'pending' })
  status: ApplicationStatus;
}
