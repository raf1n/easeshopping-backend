const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Bangladesh is 6 hours ahead of UTC all year, whatever time zone the server is in. */
const SHOP_OFFSET = 6 * HOUR;

export function startOfShopDay(moment: Date): Date {
  const local = moment.getTime() + SHOP_OFFSET;
  return new Date(local - (local % DAY) - SHOP_OFFSET);
}

export function startOfShopMonth(moment: Date): Date {
  const local = new Date(moment.getTime() + SHOP_OFFSET);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth()) - SHOP_OFFSET);
}

export function startOfShopYear(moment: Date): Date {
  const local = new Date(moment.getTime() + SHOP_OFFSET);
  return new Date(Date.UTC(local.getUTCFullYear(), 0) - SHOP_OFFSET);
}

export function endOfShopDay(moment: Date): Date {
  return new Date(startOfShopDay(moment).getTime() + DAY);
}
