import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { lowerCaseTransformer } from '../../../database/lower-case.transformer';

export type UserRole = 'buyer' | 'seller' | 'admin';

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
  shop_name?: string;
  shop_address?: string;
  shop_logo?: string;
  shop_cover?: string;
  opens_at?: string;
  close_at?: string;
  greetings_message?: string;
  social?: SocialLink[];
  seo_title?: string;
  seo_des?: string;
  rating?: number;
}

@Entity('users')
export class User extends BaseEntity {
  @Column({ unique: true })
  slug: string;

  @Column({ unique: true, transformer: lowerCaseTransformer })
  email: string;

  /** The customer account a seller applied from. */
  @Index()
  @Column({ nullable: true, transformer: lowerCaseTransformer })
  user_email: string;

  @Column({ nullable: true })
  fullName: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  avatar: string;

  @Index()
  @Column({ type: 'varchar', default: 'buyer' })
  role: UserRole;

  @Column({ default: 'active' })
  status: string;

  @Column({ nullable: true })
  tokenType: string;

  @Column({ type: 'jsonb', nullable: true })
  address: UserAddress;

  @Column({ type: 'jsonb', nullable: true })
  shop: Shop;
}
