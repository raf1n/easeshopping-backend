import type { SelectQueryBuilder } from 'typeorm';
import { applySort, escapeLike } from './list-query';

describe('list queries', () => {
  const columns = ['createdAt', 'price'];
  const fakeQuery = () =>
    ({
      alias: 'p',
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      expressionMap: {
        mainAlias: {
          metadata: { findColumnWithPropertyName: (name: string) => columns.includes(name) || undefined },
        },
      },
    }) as unknown as jest.Mocked<SelectQueryBuilder<object>>;

  it('escapes wildcards in search text', () => {
    expect(escapeLike('50%_off\\')).toBe('50\\%\\_off\\\\');
  });

  it("sorts by one of the table's columns", () => {
    const qb = fakeQuery();
    applySort(qb, { sortBy: 'price', sortType: 'asc' });
    expect(qb.orderBy).toHaveBeenCalledWith('p.price', 'ASC');
    // Without it, records with the same price could show up on two pages.
    expect(qb.addOrderBy).toHaveBeenCalledWith('p.id', 'ASC');
  });

  it('falls back to newest first for unknown input', () => {
    const qb = fakeQuery();
    applySort(qb, { sortBy: 'price; drop table users', sortType: 'x' });
    expect(qb.orderBy).toHaveBeenCalledWith('p.createdAt', 'DESC');
  });

  it('can sort by named columns of joined tables', () => {
    const qb = fakeQuery();
    applySort(qb, { sortBy: 'fullName', sortType: 'asc' }, { fullName: 'user.fullName' });
    expect(qb.orderBy).toHaveBeenCalledWith('user.fullName', 'ASC');
    applySort(qb, { sortBy: 'constructor' }, {});
    expect(qb.orderBy).toHaveBeenLastCalledWith('p.createdAt', 'DESC');
  });
});
