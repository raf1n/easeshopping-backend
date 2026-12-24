import { endOfShopDay, startOfShopDay } from './shop-day';

describe('shop days', () => {
  it('start at midnight in Bangladesh', () => {
    expect(startOfShopDay(new Date('2026-12-25T17:59:00Z')).toISOString()).toBe('2026-12-24T18:00:00.000Z');
    expect(startOfShopDay(new Date('2026-12-25T18:00:00Z')).toISOString()).toBe('2026-12-25T18:00:00.000Z');
  });

  it('end when the next one starts', () => {
    expect(endOfShopDay(new Date('2026-12-25')).toISOString()).toBe('2026-12-25T18:00:00.000Z');
  });
});
