import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import type { User } from '../src/modules/accounts/users/entities/user.entity';
import { Order, type OrderStatus } from '../src/modules/sales/orders/entities/order.entity';
import { createTestApp } from './support/app';
import { checkoutBody } from './support/checkout';
import { resetDb } from './support/db';
import { makeProduct, makeUser } from './support/factories';
import { httpClient } from './support/http';

describe('seller withdrawals', () => {
  let app: NestNodeApplication;
  let http: ReturnType<typeof httpClient>;
  let ds: DataSource;
  let admin: User, seller: User, otherSeller: User, buyer: User;

  const bank = { name: 'Bank', min: 1000, max: 5000, charge: 20, description: 'Transfer' };
  const addMethod = async (changes: object = {}) =>
    (await http.post('/withdraw-methods', { ...bank, ...changes }, admin)).json();
  const withdraw = (methodSlug: string, amount: number | string, user = seller) =>
    http.post(
      '/withdraws',
      { methodSlug, amount, information: 'Account 1', sellerSlug: otherSeller.slug },
      user,
    );
  const balance = async (user = seller) => (await http.get('/withdraws/balance', user)).json();
  /** Sells products of this seller for `amount`. */
  const earn = async (amount: number, user = seller, orderStatus = 'completed') => {
    const product = await makeProduct(ds, { sellerSlug: user.slug, price: amount / 2 });
    const { slug } = (await http.post('/orders', checkoutBody([[product, 2]]), buyer)).json().order;
    await ds.getRepository(Order).update({ slug }, { orderStatus: orderStatus as OrderStatus });
    return slug as string;
  };

  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
    http = httpClient(app);
  });
  beforeEach(async () => {
    await resetDb(app);
    admin = await makeUser(ds, { role: 'admin' });
    seller = await makeUser(ds, { role: 'seller' });
    otherSeller = await makeUser(ds, { role: 'seller' });
    buyer = await makeUser(ds);
  });
  afterAll(() => app?.close());

  it('lets admins manage methods and sellers read them', async () => {
    const method = await addMethod();
    expect(method).toMatchObject({ ...bank, status: 'active' });
    const url = `/withdraw-methods/${method.slug}`;
    expect((await http.get('/withdraw-methods?search=ban&sortBy=charge', seller)).json()).toHaveLength(1);
    expect((await http.get(url, seller)).json().slug).toBe(method.slug);
    expect((await http.get(url, buyer)).statusCode).toBe(403);
    expect((await http.patch(url, { charge: 5 }, admin)).json().charge).toBe(5);
    expect((await http.patch(url, { charge: 5 }, seller)).statusCode).toBe(403);
    expect((await http.post('/withdraw-methods', bank, seller)).statusCode).toBe(403);
    expect((await http.del(url, admin)).statusCode).toBe(200);
  });

  it.each([{ min: 999 }, { max: 500_001 }, { min: 3000, max: 2000 }, { charge: 101 }])(
    'rejects a method with %j',
    async (change) => {
      expect((await http.post('/withdraw-methods', { ...bank, ...change }, admin)).statusCode).toBe(400);
    },
  );

  it('keeps withdrawals inside the limits of the method', async () => {
    const { slug } = await addMethod();
    await earn(9000);
    for (const amount of [999, 5001]) expect((await withdraw(slug, amount)).statusCode).toBe(400);
    expect((await withdraw(slug, '1000')).json()).toMatchObject({
      amount: 1000,
      methodSlug: slug,
      charge: 200,
      status: 'pending',
    });
  });

  it('refuses unknown and inactive methods', async () => {
    const { slug } = await addMethod({ status: 'inactive' });
    expect((await withdraw(slug, 2000)).statusCode).toBe(400);
    expect((await withdraw('unknown', 2000)).statusCode).toBe(400);
  });

  it('files withdrawals for the signed-in seller, and shows each seller only their own', async () => {
    const { slug } = await addMethod();
    await earn(3000);
    await earn(3000, otherSeller);
    expect((await withdraw(slug, 2000)).json().sellerSlug).toBe(seller.slug);
    await withdraw(slug, 3000, otherSeller);
    expect((await http.get('/withdraws', seller)).json()).toMatchObject({
      items: [{ amount: 2000, method: { name: 'Bank' }, seller: { email: seller.email } }],
      total: 1,
    });
    expect((await http.get('/withdraws', admin)).json().total).toBe(2);
    expect((await withdraw(slug, 2000, buyer)).statusCode).toBe(403);
    expect((await withdraw(slug, 2000, admin)).statusCode).toBe(403);
  });

  describe('balance', () => {
    it("counts the seller's part of completed orders only", async () => {
      await earn(3000);
      await earn(1000, seller, 'delivered');
      await earn(5000, otherSeller);
      expect(await balance()).toEqual({ earned: 3000, withdrawn: 0, pending: 0, available: 3000 });
      expect((await http.get('/withdraws/balance', admin)).statusCode).toBe(403);
    });

    it('never pays out more than was earned, even for two requests at once', async () => {
      const { slug } = await addMethod();
      await earn(3000);
      expect((await withdraw(slug, 3001)).statusCode).toBe(409);
      const answers = await Promise.all([withdraw(slug, 2000), withdraw(slug, 2000)]);
      expect(answers.map(({ statusCode }) => statusCode).sort()).toEqual([201, 409]);
      expect(await balance()).toMatchObject({ pending: 2000, available: 1000 });
    });

    it('follows the decision of the admin', async () => {
      const { slug } = await addMethod();
      await earn(4000);
      const [paid, rejected] = [(await withdraw(slug, 1000)).json(), (await withdraw(slug, 2000)).json()];
      const decide = (withdrawSlug: string, status: string, user = admin) =>
        http.patch(`/withdraws/${withdrawSlug}`, { status }, user);

      expect((await decide(paid.slug, 'paid', seller)).statusCode).toBe(403);
      expect((await decide(paid.slug, 'paid')).json()).toMatchObject({ status: 'paid' });
      await decide(rejected.slug, 'rejected');
      expect((await decide(rejected.slug, 'paid')).statusCode).toBe(409);
      expect(await balance()).toEqual({ earned: 4000, withdrawn: 1000, pending: 0, available: 3000 });
      expect((await http.get('/withdraws?status=paid', admin)).json().total).toBe(1);
    });
  });

  it('keeps methods that were used', async () => {
    const { slug } = await addMethod();
    await earn(3000);
    await withdraw(slug, 1000);
    expect((await http.del(`/withdraw-methods/${slug}`, admin)).statusCode).toBe(409);
  });
});
