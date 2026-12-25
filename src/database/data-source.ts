import { DataSource, type DataSourceOptions } from 'typeorm';
import { entities } from './entities';
import { migrations } from './migrations';
import { SnakeCaseNamingStrategy } from './naming.strategy';

export const dataSourceOptions = (url: string) =>
  ({
    type: 'postgres',
    url,
    entities,
    migrations,
    namingStrategy: new SnakeCaseNamingStrategy(),
    uuidExtension: 'pgcrypto', // Makes TypeORM use the built-in gen_random_uuid().
    installExtensions: false,
    synchronize: false,
  }) satisfies DataSourceOptions;

/** The running app also limits how long it waits, so that one slow query cannot hold up every visitor. */
export const appDataSourceOptions = (url: string, poolSize: number): DataSourceOptions => ({
  ...dataSourceOptions(url),
  poolSize,
  connectTimeoutMS: 10_000, // Long enough for a serverless database to wake up.
  // As `options`, because Neon ignores these limits when `pg` sends them by its own settings.
  extra: { options: '-c statement_timeout=15s -c idle_in_transaction_session_timeout=15s' },
});

/** Used by the TypeORM command line for migrations. */
export default new DataSource(dataSourceOptions(process.env.DATABASE_URL));
