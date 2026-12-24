import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import { Order } from '../src/modules/sales/orders/entities/order.entity';
import { User } from '../src/modules/accounts/users/entities/user.entity';
import { createTestApp } from './support/app';
import { checkoutBody } from './support/checkout';
import { resetDb } from './support/db';
import { makeCategory, makeProduct, makeUser } from './support/factories';
import { httpClient } from './support/http';

describe('home page and dashboard', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  let http: ReturnType<typeof httpClient>;
  let admin: User, seller: User, alice: User, bob: User;

  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
    http = httpClient(app);
  });
  beforeEach(async () => {
    await resetDb(app);
    admin = await makeUser(ds, { role: 'admin' });
    seller = await makeUser(ds, { role: 'seller' });
    alice = await makeUser(ds);
    bob = await makeUser(ds);
  });
  afterAll(() => app?.close());

  it('returns every home page section', async () => {
    const response = await http.get('/home');
    expect(Object.keys(response.json()).sort()).toEqual([
      'adOne',
      'adTwo',
      'featuredCategories',
      'flashSale',
      'popularCategories',
      'sliderOne',
      'sliderTwo',
      'sliders',
    ]);
  });

  it('puts each advertisement and the flash sale banner in its place', async () => {
    const places = {
      adOne: 'Homepage Single Banner One',
      adTwo: 'Homepage Single Banner Two',
      sliderOne: 'Slider Banner One',
      sliderTwo: 'Slider Banner Two',
    };
    for (const adName of Object.values(places)) await http.post('/advertisements', { adName }, admin);
    await http.put('/flash-sale/content', { name: 'flashcontnet', title: 'Sale' }, admin);

    const home = (await http.get('/home')).json();
    for (const [key, adName] of Object.entries(places)) expect(home[key]).toMatchObject({ adName });
    expect(home.flashSale).toMatchObject({ title: 'Sale' });
  });

  it('leaves out hidden categories', async () => {
    const { catSlug, catName } = await makeCategory(ds, { catStatus: 'inactive' });
    await http.post('/popular-categories', { catSlug }, admin);
    await http.post('/featured-categories', { catSlug, catName }, admin);
    await http.post('/mega-menu-categories', { catSlug, catName, subCatList: [] }, admin);
    expect((await http.get('/home')).json()).toMatchObject({ popularCategories: [], featuredCategories: [] });
    expect((await http.get('/mega-menu-categories/header')).json()).toEqual([]);
  });

  it('shows category changes without a restart', async () => {
    await http.get('/wo-user');
    const { catSlug } = await makeCategory(ds);
    const site = (await http.get('/wo-user')).json();
    expect(site.categories.map((category: { catSlug: string }) => category.catSlug)).toContain(catSlug);
    expect(site).toMatchObject({ brands: [], subCategories: [] });
  });

  it('returns user, cart and wishlist only to their owner', async () => {
    expect((await http.get(`/with-user/${alice.slug}`)).statusCode).toBe(401);
    expect((await http.get(`/with-user/${alice.slug}`, bob)).statusCode).toBe(403);
    expect((await http.get(`/with-user/${alice.slug}`, alice)).json()).toMatchObject({
      user: { slug: alice.slug },
      categories: [],
      cart: [],
      wishlist: [],
    });
  });

  describe('dashboard', () => {
    it('is for admins only', async () => {
      expect((await http.get('/dashboard?search=')).statusCode).toBe(401);
      expect((await http.get('/dashboard?search=', seller)).statusCode).toBe(403);
    });

    it('counts records and lists the orders placed today', async () => {
      const product = await makeProduct(ds);
      const order = async () =>
        (await http.post('/orders', checkoutBody([[product, 1]]), alice)).json().order.slug as string;
      const [today, old] = [await order(), await order()];
      await ds.query(
        `UPDATE orders SET created_at = now() - interval '2 days', order_status = 'completed' WHERE slug = $1`,
        [old],
      );

      const counts = (await http.get('/dashboard?sortBy=createdAt&sortType=desc&search=', admin)).json();
      expect(counts).toMatchObject({
        allOrdersCount: 2,
        pendingOrdersCount: 1,
        completedOrdersCount: 1,
        declinedOrdersCount: 0,
        usersCount: 4,
        productCount: 1,
        brandCount: 0,
        categoryCount: 1,
        reviewCount: 0,
        reportedCount: 0,
      });
      expect(counts.todayNewOrders).toMatchObject({
        items: [{ slug: today, userData: { slug: alice.slug } }],
        total: 1,
      });
      expect(await ds.getRepository(Order).count()).toBe(2);
    });

    it('shows sellers their own figures', async () => {
      const own = await makeProduct(ds, { sellerSlug: seller.slug, price: 100 });
      const house = await makeProduct(ds);
      const lines = checkoutBody([
        [own, 2],
        [house, 1],
      ]);
      const order = async (orderStatus: string, placedAt = 'now()') => {
        const { slug } = (await http.post('/orders', lines, alice)).json().order;
        await ds.query(`UPDATE orders SET created_at = ${placedAt}, order_status = $1 WHERE slug = $2`, [
          orderStatus,
          slug,
        ]);
      };
      await order('completed');
      await order('pending');
      await order('completed', `now() - interval '2 years'`);
      await http.post('/orders', checkoutBody([[house, 1]]), alice);

      expect((await http.get('/dashboard/seller', admin)).statusCode).toBe(403);
      const sold = { quantity: 2, amount: 200 };
      expect((await http.get('/dashboard/seller', seller)).json()).toEqual({
        allOrdersCount: 3,
        pendingOrdersCount: 1,
        completedOrdersCount: 2,
        declinedOrdersCount: 0,
        todayOrdersCount: 2,
        productCount: 1,
        reviewCount: 0,
        reportedCount: 0,
        sales: { today: sold, thisMonth: sold, thisYear: sold, total: { quantity: 4, amount: 400 } },
      });
    });
  });
});
