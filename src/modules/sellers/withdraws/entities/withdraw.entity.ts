import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { notNegative, oneOf } from '../../../../database/checks';
import { numericTransformer } from '../../../../database/numeric.transformer';
import { User } from '../../../accounts/users/entities/user.entity';
import { WithdrawMethod } from '../../withdraw-methods/entities/withdraw-method.entity';

/** A pending request is paid or rejected by an admin, by hand. Both are final. */
export const WITHDRAW_STATUSES = ['pending', 'paid', 'rejected'] as const;
export type WithdrawStatus = (typeof WITHDRAW_STATUSES)[number];

@Check('withdraws_status', oneOf('status', WITHDRAW_STATUSES))
@Check('withdraws_money', `amount > 0 AND ${notNegative('charge')}`)
@Entity('withdraws')
export class Withdraw extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Index()
  @Column()
  sellerSlug: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'seller_slug', referencedColumnName: 'slug' })
  seller?: User;

  @Index()
  @Column()
  methodSlug: string;

  @ManyToOne(() => WithdrawMethod, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'method_slug', referencedColumnName: 'slug' })
  method?: WithdrawMethod;

  /** What leaves the seller's balance. */
  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  amount: number;

  /** The part of `amount` that the shop keeps, at the method's rate on the day of the request. */
  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer, default: 0 })
  charge: number;

  @Column({ nullable: true })
  information: string;

  @Index()
  @Column({ type: 'varchar', default: 'pending' })
  status: WithdrawStatus;
}
