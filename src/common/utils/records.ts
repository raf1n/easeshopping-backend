import type { FindOptionsWhere, ObjectLiteral, Repository } from 'typeorm';

/** Copies the given values, and skips undefined ones. A list or object replaces the old one. */
export function applyChanges<T extends object>(record: T, changes: Partial<T>): T {
  const given = Object.entries(changes).filter(([, value]) => value !== undefined);
  return Object.assign(record, Object.fromEntries(given));
}

/**
 * Changes one record. A missing record becomes a 404 answer.
 * The row stays locked until it is saved, so that a sale or a block at the same moment is not undone.
 * Pass a function when the changes depend on the record, or must be checked against it.
 */
export function updateOrFail<T extends ObjectLiteral>(
  repository: Repository<T>,
  where: FindOptionsWhere<T>,
  changes: Partial<T> | ((record: T) => Partial<T>),
): Promise<T> {
  return repository.manager.transaction(async (manager) => {
    const record = await manager.findOneOrFail(repository.target, {
      where,
      lock: { mode: 'pessimistic_write' },
    });
    const given = typeof changes === 'function' ? changes(record) : changes;
    return manager.save(applyChanges(record, given));
  });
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
