import type { DataSource, DeepPartial, EntityManager, EntityTarget, ObjectLiteral } from 'typeorm';
import dataSource from '../data-source';

/** Adds the rows that do not exist yet. Rows need fixed slugs, so that a second run finds them. */
export async function insertMissing<T extends ObjectLiteral>(
  manager: EntityManager,
  entity: EntityTarget<T>,
  rows: DeepPartial<T>[],
): Promise<void> {
  const values = manager.create(entity, rows);
  await manager.createQueryBuilder().insert().into(entity).values(values).orIgnore().execute();
}

/** Runs a seed from the command line. */
export async function runSeed(seed: (dataSource: DataSource) => Promise<void>): Promise<void> {
  await dataSource.initialize();
  try {
    await seed(dataSource);
    console.log('Done');
  } finally {
    await dataSource.destroy();
  }
}
