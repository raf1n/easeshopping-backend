import { ApiProperty } from '@nestjs/swagger';
import { Check, Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../../common/entities/base.entity';
import { oneOf } from '../../../../database/checks';
import { STATUSES, type Status } from '../../../../common/status';
import { lowerCaseTransformer } from '../../../../database/lower-case.transformer';

export const USER_ROLES = ['buyer', 'seller', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export class UserAddress {
  country?: string;
  state?: string;
  city?: string;
  address?: string;
}

export class SocialLink {
  [key: string]: string;
}

export class Shop {
  shopName?: string;
  shopAddress?: string;
  shopLogo?: string;
  shopCover?: string;
  opensAt?: string;
  closeAt?: string;
  greetingsMessage?: string;
  @ApiProperty({
    required: false,
    type: 'array',
    items: { type: 'object', additionalProperties: { type: 'string' } },
  })
  social?: SocialLink[];
  seoTitle?: string;
  seoDes?: string;
  rating?: number;
}

@Check('users_role', oneOf('role', USER_ROLES))
@Check('users_status', oneOf('status', STATUSES))
@Entity('users')
export class User extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column({ unique: true, transformer: lowerCaseTransformer })
  email: string;

  @Column({ default: false })
  emailVerified: boolean;

  /** The customer account a seller applied from. */
  @Index()
  @Column({ nullable: true, transformer: lowerCaseTransformer })
  userEmail: string;

  @Column({ nullable: true })
  fullName: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  avatar: string;

  @Index()
  @Column({ type: 'varchar', default: 'buyer' })
  role: UserRole;

  @Column({ type: 'varchar', default: 'active' })
  status: Status;

  @Column({ type: 'jsonb', nullable: true })
  address: UserAddress;

  @Column({ type: 'jsonb', nullable: true })
  shop: Shop;
}
