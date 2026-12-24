import { DataSource, type DataSourceOptions } from 'typeorm';
import { entities } from './entities';
import { migrations } from './migrations';
import { SnakeCaseNamingStrategy } from './naming.strategy';

export const dataSourceOptions = (url: string): DataSourceOptions => ({
  type: 'postgres',
  url,
  entities,
  migrations,
  namingStrategy: new SnakeCaseNamingStrategy(),
  uuidExtension: 'pgcrypto', // Makes TypeORM use the built-in gen_random_uuid().
  installExtensions: false,
  synchronize: false,
});

/** Used by the TypeORM command line for migrations. */
export default new DataSource(dataSourceOptions(process.env.DATABASE_URL));
