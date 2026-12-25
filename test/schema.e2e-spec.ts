import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import { Product } from '../src/modules/catalog/products/entities/product.entity';
import { User } from '../src/modules/accounts/users/entities/user.entity';
import { createTestApp } from './support/app';
import { checkoutBody } from './support/checkout';
import { resetDb } from './support/db';
import { makeCoupon, makeProduct, makeUser } from './support/factories';
import { httpClient } from './support/http';

describe('schema', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
  });
  beforeEach(() => resetDb(app));
  afterAll(() => app?.close());

  it('rejects negative stock', async () => {
    const p = await makeProduct(ds, { stock: 1 });
    await expect(ds.query('UPDATE products SET stock = -1 WHERE slug = $1', [p.slug])).rejects.toMatchObject({
      driverError: { code: '23514' },
    });
  });

  it('treats emails as equal regardless of case', async () => {
    await makeUser(ds, { email: 'a@example.com' });
    await expect(makeUser(ds, { email: 'A@Example.com' })).rejects.toMatchObject({
      driverError: { code: '23505' },
    });
    expect(await ds.getRepository(User).countBy({ email: 'A@EXAMPLE.com' })).toBe(1);
  });

  it.each([
    ['products', 'price', -1],
    ['products', 'offer_price', -1],
    ['products', 'status', 'gone'],
    ['products', 'approval_status', 'maybe'],
    ['users', 'role', 'owner'],
    ['users', 'status', 'gone'],
    ['orders', 'total', -1],
    ['orders', 'order_status', 'lost'],
    ['orders', 'payment_status', 'maybe'],
    ['orders', 'payment_method', 'gold'],
    ['coupons', 'apply_qty', -1],
    ['coupons', 'status', 'gone'],
  ])('does not store %s.%s = %s', async (table, column, value) => {
    const buyer = await makeUser(ds);
    const product = await makeProduct(ds);
    await makeCoupon(ds);
    await httpClient(app).post('/orders', checkoutBody([[product, 1]]), buyer);
    await expect(ds.query(`UPDATE ${table} SET ${column} = $1`, [value])).rejects.toMatchObject({
      driverError: { code: '23514' },
    });
  });

  it('finds products by part of their name with an index', async () => {
    const indexes = await ds.query(`SELECT indexdef FROM pg_indexes WHERE tablename = 'products'`);
    expect(JSON.stringify(indexes)).toContain('gin_trgm_ops');
  });

  it('returns money as a number', async () => {
    const p = await makeProduct(ds, { price: 19.99 });
    const saved = await ds.getRepository(Product).findOneByOrFail({ slug: p.slug });
    expect(saved.price).toBe(19.99);
  });

  it('protects a category that still has products', async () => {
    const p = await makeProduct(ds);
    await expect(ds.query('DELETE FROM categories WHERE cat_slug = $1', [p.catSlug])).rejects.toMatchObject({
      driverError: { code: '23503' },
    });
  });

  it('has a migration for every entity change', async () => {
    const { upQueries } = await ds.driver.createSchemaBuilder().log();
    expect(upQueries.map((q) => q.query)).toEqual([]);
  });
});
