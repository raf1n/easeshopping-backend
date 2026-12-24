import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import type { User } from '../src/modules/accounts/users/entities/user.entity';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';
import { makeUser } from './support/factories';
import { httpClient } from './support/http';

describe('seller withdrawals', () => {
  let app: NestNodeApplication;
  let http: ReturnType<typeof httpClient>;
  let admin: User, seller: User, otherSeller: User, buyer: User;

  const bank = { name: 'Bank', min: 1000, max: 5000, charge: 20, description: 'Transfer' };
  const addMethod = async (changes: object = {}) =>
    (await http.post('/withdraw-methods', { ...bank, ...changes }, admin)).json();
  const withdraw = (method: string, amount: number | string, user = seller) =>
    http.post('/withdraws', { method, amount, information: 'Account 1', sellerSlug: otherSeller.slug }, user);

  beforeAll(async () => {
    app = await createTestApp();
    http = httpClient(app);
  });
  beforeEach(async () => {
    await resetDb(app);
    const ds = app.get(DataSource);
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

  it.each([{ min: 999 }, { max: 500_001 }, { min: 3000, max: 2000 }])(
    'rejects a method with %j',
    async (change) => {
      expect((await http.post('/withdraw-methods', { ...bank, ...change }, admin)).statusCode).toBe(400);
    },
  );

  it('keeps withdrawals inside the limits of the method', async () => {
    const { slug } = await addMethod();
    for (const amount of [999, 5001]) expect((await withdraw(slug, amount)).statusCode).toBe(400);
    expect((await withdraw(slug, '1000')).json()).toMatchObject({ amount: 1000, method: slug });
  });

  it('refuses unknown and inactive methods', async () => {
    const { slug } = await addMethod({ status: 'inactive' });
    expect((await withdraw(slug, 2000)).statusCode).toBe(400);
    expect((await withdraw('unknown', 2000)).statusCode).toBe(400);
  });

  it('files withdrawals for the signed-in seller, and shows each seller only their own', async () => {
    const { slug } = await addMethod();
    expect((await withdraw(slug, 2000)).json().sellerSlug).toBe(seller.slug);
    await withdraw(slug, 3000, otherSeller);
    expect((await http.get('/withdraws', seller)).json()).toMatchObject([{ amount: 2000 }]);
    expect((await http.get('/withdraws', admin)).json()).toHaveLength(2);
    expect((await withdraw(slug, 2000, buyer)).statusCode).toBe(403);
    expect((await withdraw(slug, 2000, admin)).statusCode).toBe(403);
  });
});
