import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

/** A device that is signed in. Every renewal adds a token to the same family. */
@Entity('refresh_tokens')
export class RefreshToken {
  /** The SHA-256 of the token. The token itself is never stored. */
  @PrimaryColumn()
  id: string;

  @Index()
  @Column()
  familyId: string;

  @Index()
  @Column()
  userId: string;

  @Column({ type: 'timestamptz' })
  createdAt: Date;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Index()
  @Column({ type: 'timestamptz' })
  familyExpiresAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  usedAt: Date;

  /** One revoked token revokes its whole family, including tokens that are added later. */
  @Column({ default: false })
  revoked: boolean;

  @Column({ type: 'jsonb', nullable: true })
  claims: Record<string, object>;
}
