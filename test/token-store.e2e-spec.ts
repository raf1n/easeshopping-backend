import { AuthenticationStorage } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import { TokenStore } from '../src/modules/accounts/auth/tokens/token.store';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';

/** The checks that `@nestjs/authentication` publishes for every store. */
describe('TokenStore', () => {
  let app: NestNodeApplication;
  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(() => app?.close());

  class SmallTokenStore extends TokenStore {
    protected override readonly maxEmailTokens = 3;
  }

  const emptyStore = async () => {
    await resetDb(app);
    const store = new SmallTokenStore(app.get(DataSource), new AuthenticationStorage());
    return { refreshTokens: store, emailTokens: store };
  };
  const contract = authenticationStoreContract(emptyStore, {
    contracts: ['refreshTokens', 'emailTokens'],
    concurrent: true,
    maxPending: 3,
  });

  it.each(contract.map(({ name, run }) => [name, run] as const))('%s', (_name, run) => run());
});
