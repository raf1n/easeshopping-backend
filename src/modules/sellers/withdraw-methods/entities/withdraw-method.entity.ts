import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import type { Status } from '../../../../common/status';
import { numericTransformer } from '../../../../database/numeric.transformer';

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

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer, default: 0 })
  charge: number;

  @Column({ type: 'varchar', default: 'active' })
  status: Status;

  @Column({ nullable: true })
  description: string;
}
