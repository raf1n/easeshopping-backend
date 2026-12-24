import type { Page } from '../dto/page.dto';
import type { ObjectLiteral, SelectQueryBuilder } from 'typeorm';

const MAX_PAGE_SIZE = 100;

export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}

/** Case-insensitive "contains" search. Does nothing when the search text is empty. */
export function applySearch<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  column: string,
  search?: string,
): SelectQueryBuilder<T> {
  if (!search) return qb;
  return qb.andWhere(`${column} ILIKE :search`, { search: `%${escapeLike(search)}%` });
}

/**
 * Sorts by a column of the main table, or by one of `joined`, given as `{ nameInUrl: 'alias.property' }`.
 * Unknown columns fall back to the creation date, and unknown directions to descending.
 */
export function applySort<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  { sortBy = '', sortType }: { sortBy?: string; sortType?: string },
  joined: Record<string, string> = {},
): SelectQueryBuilder<T> {
  const direction = sortType === 'asc' ? 'ASC' : 'DESC';
  if (Object.hasOwn(joined, sortBy)) return qb.orderBy(joined[sortBy], direction);

  const isColumn = qb.expressionMap.mainAlias.metadata.findColumnWithPropertyName(sortBy);
  return qb.orderBy(`${qb.alias}.${isColumn ? sortBy : 'createdAt'}`, direction);
}

/** Loads one page, and counts the records on all of them. */
export async function findPage<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  query: { page?: string; limit?: string },
): Promise<Page<T>> {
  const { skip, take } = pageOf(query);
  const [items, total] = await qb.skip(skip).take(take).getManyAndCount();
  return { items, total };
}

/** Pages start at 0, as the frontends send them. */
export function pageOf(query: { page?: string | number; limit?: string | number }) {
  const page = Math.max(0, Math.trunc(Number(query.page)) || 0);
  const requested = Math.trunc(Number(query.limit)) || MAX_PAGE_SIZE;
  const take = Math.min(Math.max(1, requested), MAX_PAGE_SIZE);
  return { skip: page * take, take };
}
