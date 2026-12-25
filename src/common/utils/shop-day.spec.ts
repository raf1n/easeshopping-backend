import { endOfShopDay, startOfShopDay, startOfShopMonth, startOfShopYear } from './shop-day';

describe('shop days', () => {
  it('start at midnight in Bangladesh', () => {
    expect(startOfShopDay(new Date('2026-12-25T17:59:00Z')).toISOString()).toBe('2026-12-24T18:00:00.000Z');
    expect(startOfShopDay(new Date('2026-12-25T18:00:00Z')).toISOString()).toBe('2026-12-25T18:00:00.000Z');
  });

  it('begin months and years at midnight in Bangladesh too', () => {
    const newYearInDhaka = new Date('2026-12-31T18:30:00Z');
    expect(startOfShopMonth(newYearInDhaka).toISOString()).toBe('2026-12-31T18:00:00.000Z');
    expect(startOfShopYear(newYearInDhaka).toISOString()).toBe('2026-12-31T18:00:00.000Z');
    expect(startOfShopMonth(new Date('2026-12-25')).toISOString()).toBe('2026-11-30T18:00:00.000Z');
    expect(startOfShopYear(new Date('2026-12-25')).toISOString()).toBe('2025-12-31T18:00:00.000Z');
  });

  it('end when the next one starts', () => {
    expect(endOfShopDay(new Date('2026-12-25')).toISOString()).toBe('2026-12-25T18:00:00.000Z');
  });
});
