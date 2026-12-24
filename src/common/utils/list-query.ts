import type { ObjectLiteral, SelectQueryBuilder } from 'typeorm';
import type { PagedQueryDto } from '../dto/list-query.dto';
import type { Page } from '../dto/page.dto';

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
 * Records with equal values keep a fixed order, so that none is on two pages or on neither.
 */
export function applySort<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  { sortBy = '', sortType }: { sortBy?: string; sortType?: string },
  joined: Record<string, string> = {},
): SelectQueryBuilder<T> {
  const isColumn = qb.expressionMap.mainAlias.metadata.findColumnWithPropertyName(sortBy);
  const ownColumn = `${qb.alias}.${isColumn ? sortBy : 'createdAt'}`;
  const column = Object.hasOwn(joined, sortBy) ? joined[sortBy] : ownColumn;
  return qb.orderBy(column, sortType === 'asc' ? 'ASC' : 'DESC').addOrderBy(`${qb.alias}.id`, 'ASC');
}

/** Loads one page, and counts the records on all of them. */
export async function findPage<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  { page, limit }: Pick<PagedQueryDto, 'page' | 'limit'>,
): Promise<Page<T>> {
  const [items, total] = await qb
    .skip(page * limit)
    .take(limit)
    .getManyAndCount();
  return { items, total };
}

export function mapPage<T, R>({ items, total }: Page<T>, change: (item: T) => R): Page<R> {
  return { items: items.map(change), total };
}
