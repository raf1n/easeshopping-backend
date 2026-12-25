import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';

describe('database', () => {
  let app: NestNodeApplication;
  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(() => app?.close());

  it('connects with synchronize off', async () => {
    const dataSource = app.get(DataSource);
    expect(dataSource.options.synchronize).toBe(false);
    expect(await dataSource.query('SELECT 1 AS ok')).toEqual([{ ok: 1 }]);
  });

  it('limits how long a query may take', async () => {
    const [limits] = await app.get(DataSource).query(
      `SELECT current_setting('statement_timeout') AS statement,
              current_setting('idle_in_transaction_session_timeout') AS idle`,
    );
    expect(limits).toEqual({ statement: '15s', idle: '15s' });
  });

  it('refuses to clear a database that is not for tests', async () => {
    const notATestDb = { get: () => ({ query: () => Promise.resolve([{ name: 'easeshopping' }]) }) };
    await expect(resetDb(notATestDb as unknown as NestNodeApplication)).rejects.toThrow(/test database/);
  });
});
