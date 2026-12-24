import type { FindOptionsWhere, ObjectLiteral, Repository } from 'typeorm';

/** Copies the given values, and skips undefined ones. A list or object replaces the old one. */
export function applyChanges<T extends object>(record: T, changes: Partial<T>): T {
  const given = Object.entries(changes).filter(([, value]) => value !== undefined);
  return Object.assign(record, Object.fromEntries(given));
}

/** Changes one record. A missing record becomes a 404 answer. */
export async function updateOrFail<T extends ObjectLiteral>(
  repository: Repository<T>,
  where: FindOptionsWhere<T>,
  changes: Partial<T>,
): Promise<T> {
  const record = await repository.findOneByOrFail(where);
  return repository.manager.save(applyChanges(record, changes));
}

/** Deletes one record and returns it. A missing record becomes a 404 answer. */
export async function removeOrFail<T extends ObjectLiteral>(
  repository: Repository<T>,
  where: FindOptionsWhere<T>,
): Promise<T> {
  const record = await repository.findOneByOrFail(where);
  await repository.delete(where);
  return record;
}
