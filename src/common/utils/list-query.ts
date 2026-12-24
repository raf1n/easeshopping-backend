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
 * Sorts by one of the allowed columns, given as `{ nameInUrl: 'alias.property' }`.
 * Unknown names fall back to the first column, and unknown directions to newest first.
 */
export function applySort<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  allowed: Record<string, string>,
  sortBy?: string,
  sortType?: string,
): SelectQueryBuilder<T> {
  const column = Object.hasOwn(allowed, sortBy ?? '') ? allowed[sortBy] : Object.values(allowed)[0];
  return qb.orderBy(column, sortType === 'asc' ? 'ASC' : 'DESC');
}

/** Pages start at 0, as the frontends send them. */
export function pageOf(query: { page?: string | number; limit?: string | number }) {
  const page = Math.max(0, Math.trunc(Number(query.page)) || 0);
  const requested = Math.trunc(Number(query.limit)) || MAX_PAGE_SIZE;
  const take = Math.min(Math.max(1, requested), MAX_PAGE_SIZE);
  return { skip: page * take, take };
}
