import { Client } from 'pg';
import { DataSource } from 'typeorm';
import { dataSourceOptions } from '../../src/database/data-source';
import { MAX_WORKERS, templateName, urlFor, workerDatabase } from './database-url';

/** Migrates one test database, then gives each Jest worker its own copy. */
export default async function globalSetup() {
  if (!templateName.endsWith('_test')) throw new Error('The test database name must end in _test');

  const admin = new Client({ connectionString: urlFor('postgres') });
  await admin.connect();
  try {
    await admin.query(`DROP DATABASE IF EXISTS "${templateName}" WITH (FORCE)`);
    await admin.query(`CREATE DATABASE "${templateName}"`);

    const dataSource = await new DataSource(dataSourceOptions(urlFor(templateName))).initialize();
    await dataSource.runMigrations();
    await dataSource.destroy();

    for (let id = 1; id <= MAX_WORKERS; id++) {
      await admin.query(`DROP DATABASE IF EXISTS "${workerDatabase(id)}" WITH (FORCE)`);
      await admin.query(`CREATE DATABASE "${workerDatabase(id)}" TEMPLATE "${templateName}"`);
    }
  } finally {
    await admin.end();
  }
}
