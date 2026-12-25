import { AuthenticationStorage } from '@nestjs/authentication';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { TokenStore } from '../src/modules/accounts/auth/tokens/token.store';
import { createTestApp } from './support/app';

describe('production', () => {
  const environment = process.env.NODE_ENV;
  let app: NestNodeApplication;

  beforeAll(async () => {
    process.env.NODE_ENV = 'production';
    app = await createTestApp();
  });
  afterAll(async () => {
    process.env.NODE_ENV = environment;
    await app?.close();
  });

  it('keeps tokens in the database', () => {
    const storage = app.get(AuthenticationStorage);
    expect(storage.refreshTokens).toBeInstanceOf(TokenStore);
    expect(storage.emailTokens).toBeInstanceOf(TokenStore);
  });
});
