import {
  AuthenticationStorage,
  type EmailTokenPurpose,
  type EmailTokenRecord,
  type EmailTokenStore,
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { DataSource, IsNull, LessThanOrEqual, type FindOptionsWhere } from 'typeorm';
import { EmailToken } from './email-token.entity';
import { RefreshToken } from './refresh-token.entity';

/**
 * Keeps refresh tokens and emailed links in PostgreSQL for `@nestjs/authentication`.
 * Whatever may happen only once is decided by a single statement, so it holds with several app instances.
 */
@Injectable()
export class TokenStore implements RefreshTokenStore, EmailTokenStore {
  /** Anyone can ask for an emailed link, so their number is limited. */
  protected readonly maxEmailTokens: number = 100_000;

  constructor(
    private readonly dataSource: DataSource,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this, emailTokens: this });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const row = await this.refreshTokens.findOneBy({ id });
    if (!row) return undefined;
    const { revoked: _revoked, ...record } = row;
    return withoutNulls(record);
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.refreshTokens.insert({ ...record } as RefreshToken);
    const expired = this.lockedIds({ familyExpiresAt: LessThanOrEqual(record.createdAt) });
    await this.refreshTokens
      .createQueryBuilder()
      .delete()
      .where(`id IN (${expired.getQuery()})`, expired.getParameters())
      .execute();
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const { affected } = await this.refreshTokens.update({ id, usedAt: IsNull() }, { usedAt: at });
    return affected === 1;
  }

  revokeRefreshTokenFamily(familyId: string): Promise<void> {
    return this.revoke({ familyId });
  }

  revokeUserRefreshTokens(userId: string): Promise<void> {
    return this.revoke({ userId });
  }

  isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    return this.refreshTokens.existsBy({ familyId, revoked: true });
  }

  async saveEmailToken(record: EmailTokenRecord): Promise<void> {
    await this.emailTokens.insert({ ...record });
    await this.emailTokens.delete({ expiresAt: LessThanOrEqual(record.createdAt) });
    const [oldest] = await this.emailTokens.find({
      select: { expiresAt: true },
      order: { expiresAt: 'DESC' },
      skip: this.maxEmailTokens,
      take: 1,
    });
    if (oldest) await this.emailTokens.delete({ expiresAt: LessThanOrEqual(oldest.expiresAt) });
  }

  async consumeEmailToken(id: string, purpose: EmailTokenPurpose): Promise<EmailTokenRecord | undefined> {
    const deleted = await this.emailTokens
      .createQueryBuilder()
      .delete()
      .where({ id, purpose })
      .returning('*')
      .execute();
    const [row] = deleted.raw as Record<string, unknown>[];
    if (!row) return undefined;
    // The query builder returns the database's own column names.
    const { columns } = this.emailTokens.metadata;
    return withoutNulls(
      Object.fromEntries(columns.map((column) => [column.propertyName, row[column.databaseName]])),
    ) as unknown as EmailTokenRecord;
  }

  async deleteUserEmailTokens(userId: string, purpose: EmailTokenPurpose): Promise<void> {
    await this.emailTokens.delete({ userId, purpose });
  }

  private get refreshTokens() {
    return this.dataSource.getRepository(RefreshToken);
  }

  private get emailTokens() {
    return this.dataSource.getRepository(EmailToken);
  }

  private async revoke(where: FindOptionsWhere<RefreshToken>): Promise<void> {
    const tokens = this.lockedIds(where);
    await this.refreshTokens
      .createQueryBuilder()
      .update()
      .set({ revoked: true })
      .where(`id IN (${tokens.getQuery()})`, tokens.getParameters())
      .execute();
  }

  /** Locks rows in one fixed order, so that statements on the same rows cannot block each other forever. */
  private lockedIds(where: FindOptionsWhere<RefreshToken>) {
    return this.refreshTokens
      .createQueryBuilder('token')
      .select('token.id')
      .where(where)
      .orderBy('token.id')
      .setLock('pessimistic_write');
  }
}

/** The package expects missing values to be left out. */
function withoutNulls<T extends object>(row: T): T {
  return Object.fromEntries(Object.entries(row).filter(([, value]) => value !== null)) as T;
}
