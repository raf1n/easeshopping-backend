import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { numericTransformer } from '../../../database/numeric.transformer';
import { User } from '../../users/entities/user.entity';

@Entity('withdraws')
export class Withdraw extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Index()
  @Column()
  seller_slug: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'seller_slug', referencedColumnName: 'slug' })
  seller?: User;

  @Column()
  method: string;

  @Column({ type: 'numeric', precision: 12, scale: 2, transformer: numericTransformer })
  amount: number;

  @Column({ nullable: true })
  information: string;
}
