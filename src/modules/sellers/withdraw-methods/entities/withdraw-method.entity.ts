import { Check, Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { oneOf } from '../../../../database/checks';
import { STATUSES, type Status } from '../../../../common/status';
import { numericTransformer } from '../../../../database/numeric.transformer';

@Check('withdraw_methods_status', oneOf('status', STATUSES))
@Check('withdraw_methods_money', `min >= 0 AND max >= min AND charge BETWEEN 0 AND 100`)
@Entity('withdraw_methods')
export class WithdrawMethod extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column()
  name: string;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  min: number;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  max: number;

  /** In percent of the amount. */
  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer, default: 0 })
  charge: number;

  @Column({ type: 'varchar', default: 'active' })
  status: Status;

  @Column({ nullable: true })
  description: string;
}
