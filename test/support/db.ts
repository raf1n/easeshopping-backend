import type { NestNodeApplication } from '@nestjs/platform-node';
import { ThrottlerStorage, type ThrottlerStorageService } from '@nestjs/throttler';
import { DataSource } from 'typeorm';

/** Empties every table and forgets request limits. Refuses to touch anything but a test database. */
export async function resetDb(app: NestNodeApplication): Promise<void> {
  const dataSource = app.get(DataSource);
  const [{ name }] = await dataSource.query('SELECT current_database() AS name');
  if (!/_test_\d+$/.test(name)) throw new Error(`"${name}" is not a test database`);

  const tables = dataSource.entityMetadatas.map((entity) => `"${entity.tableName}"`);
  if (tables.length) await dataSource.query(`TRUNCATE ${tables.join(', ')} CASCADE`);
  app.get<ThrottlerStorageService>(ThrottlerStorage, { strict: false })['evictIdleRecords'](Infinity);
}
