import type { SelectQueryBuilder } from 'typeorm';
import { applySort, escapeLike, pageOf } from './list-query';

describe('list queries', () => {
  const fakeQuery = () =>
    ({ orderBy: jest.fn().mockReturnThis() }) as unknown as jest.Mocked<SelectQueryBuilder<object>>;

  it('escapes wildcards in search text', () => {
    expect(escapeLike('50%_off\\')).toBe('50\\%\\_off\\\\');
  });

  it('sorts by an allowed column', () => {
    const qb = fakeQuery();
    applySort(qb, { createdAt: 'p.createdAt', price: 'p.price' }, 'price', 'asc');
    expect(qb.orderBy).toHaveBeenCalledWith('p.price', 'ASC');
  });

  it('falls back to the first column, newest first, for unknown input', () => {
    const qb = fakeQuery();
    applySort(qb, { createdAt: 'p.createdAt', price: 'p.price' }, 'price; drop table users', 'x');
    expect(qb.orderBy).toHaveBeenCalledWith('p.createdAt', 'DESC');
  });

  it('does not treat inherited object keys as columns', () => {
    const qb = fakeQuery();
    applySort(qb, { createdAt: 'p.createdAt' }, 'constructor', 'asc');
    expect(qb.orderBy).toHaveBeenCalledWith('p.createdAt', 'ASC');
  });

  it('caps page size and counts pages from zero', () => {
    expect(pageOf({ page: '2', limit: '5000' })).toEqual({ skip: 200, take: 100 });
    expect(pageOf({ page: '-1', limit: 'abc' })).toEqual({ skip: 0, take: 100 });
  });
});
