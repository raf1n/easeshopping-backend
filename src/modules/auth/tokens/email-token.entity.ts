import type { EmailTokenPurpose } from '@nestjs/authentication';
import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

/** A link that was emailed to verify an address or to choose a new password. */
@Entity('email_tokens')
@Index(['userId', 'purpose'])
export class EmailToken {
  /** The SHA-256 of the token. The token itself is only in the email. */
  @PrimaryColumn()
  id: string;

  @Column({ type: 'varchar' })
  purpose: EmailTokenPurpose;

  @Column()
  userId: string;

  @Column()
  email: string;

  /** Ties a password link to the password it replaces, so that any change cancels the link. */
  @Column({ nullable: true })
  fingerprint: string;

  @Column({ type: 'timestamptz' })
  createdAt: Date;

  @Index()
  @Column({ type: 'timestamptz' })
  expiresAt: Date;
}
