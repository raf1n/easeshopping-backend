import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource, type Repository } from 'typeorm';
import { MailService } from '../src/modules/mail/mail.service';
import { Product } from '../src/modules/products/entities/product.entity';
import { User } from '../src/modules/users/entities/user.entity';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';
import { makeProduct, makeUser } from './support/factories';
import type { FakeMailService } from './support/fakes';
import { httpClient } from './support/http';

describe('users', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  let users: Repository<User>;
  let http: ReturnType<typeof httpClient>;
  let admin: User, seller: User, alice: User, bob: User;

  const shopBody = {
    email: 'changed@example.com',
    phone: '123',
    role: 'admin',
    status: 'active',
    shop: {
      shopName: 'New name',
      shopAddress: 'Dhaka',
      greetingsMessage: 'Hello',
      social: [{ icon: 'fb' }],
    },
  };
  const application = {
    email: 'shop@example.com',
    fullName: 'Shop Owner',
    avatar: 'https://example.com/a.png',
    phone: '123',
    shop: { shopName: 'My shop', shopAddress: 'Dhaka' },
  };

  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
    users = ds.getRepository(User);
    http = httpClient(app);
  });
  beforeEach(async () => {
    await resetDb(app);
    admin = await makeUser(ds, { role: 'admin' });
    seller = await makeUser(ds, {
      role: 'seller',
      userEmail: 'owner@example.com',
      shop: { shopName: 'Old', rating: 4.5 },
    });
    alice = await makeUser(ds, { fullName: 'Alice' });
    bob = await makeUser(ds, { fullName: 'Bob' });
  });
  afterAll(() => app?.close());

  it('stops a customer reading or changing another customer', async () => {
    expect((await http.get(`/users/private/${bob.slug}`, alice)).statusCode).toBe(403);
    expect((await http.get(`/users/${bob.email}`, alice)).statusCode).toBe(403);
    expect((await http.patch(`/users/profile/${bob.email}`, { fullName: 'x' }, alice)).statusCode).toBe(403);
    expect((await http.get(`/users/private/${alice.slug}`, alice)).json().slug).toBe(alice.slug);
    expect((await http.get(`/users/private/${bob.slug}`, admin)).json().slug).toBe(bob.slug);
  });

  it.each(['/users/admins', '/users/customers', '/users/sellers?status=inactive'])(
    'keeps %s for admins',
    async (url) => {
      expect((await http.get(url, alice)).statusCode).toBe(403);
      expect((await http.get(url, admin)).statusCode).toBe(200);
    },
  );

  it('hides private fields from the public seller pages', async () => {
    const [listed] = (await http.get('/users/sellers?status=active')).json();
    const single = (await http.get(`/users/sellerWithProducts/${seller.slug}`)).json();
    for (const result of [listed, single]) {
      expect(result.slug).toBe(seller.slug);
      for (const key of ['userEmail', 'address', 'role']) expect(result).not.toHaveProperty(key);
    }
  });

  it('shows only active products on the public seller page', async () => {
    const shown = await makeProduct(ds, { sellerSlug: seller.slug });
    await makeProduct(ds, { sellerSlug: seller.slug, status: 'inactive' });
    const { sellerProducts } = (await http.get(`/users/sellerWithProducts/${seller.slug}`)).json();
    expect(sellerProducts.map((p: Product) => p.slug)).toEqual([shown.slug]);
  });

  it('searches and sorts customers', async () => {
    const names = async (query: string) =>
      (await http.get(`/users/customers?${query}`, admin)).json().map((u: User) => u.fullName);
    expect(await names('search=&sortBy=fullName&sortType=asc')).toEqual(['Alice', 'Bob']);
    expect(await names('search=ALI&sortBy=createdAt&sortType=desc')).toEqual(['Alice']);
    expect(await names('search=%25')).toEqual([]);
  });

  it('always files seller applications as inactive', async () => {
    const body = { ...application, role: 'admin', status: 'active', userEmail: 'x@example.com' };
    expect((await http.post('/users/seller_apply', body)).statusCode).toBe(401);
    expect((await http.post('/users/seller_apply', body, alice)).statusCode).toBe(201);
    expect(await users.findOneBy({ email: application.email })).toMatchObject({
      role: 'seller',
      status: 'inactive',
      userEmail: alice.email,
    });
    expect((await http.post('/users/seller_apply', body, alice)).body).toBe('already exists from  backend !');
  });

  it('keeps the shop rating and account details when shop details change', async () => {
    const res = await http.patch(`/users/shop/${seller.email}`, shopBody, seller);
    expect(res.json()).toMatchObject({
      email: seller.email,
      role: 'seller',
      phone: '123',
      shop: { shopName: 'New name', rating: 4.5, greetingsMessage: 'Hello', social: [{ icon: 'fb' }] },
    });
  });

  it('updates profiles without touching other shop details', async () => {
    const body = { fullName: 'New', phone: '9', shop: { shopAddress: 'Sylhet' } };
    const res = await http.patch(`/users/profile/${seller.email}`, body, seller);
    expect(res.json()).toMatchObject({
      fullName: 'New',
      shop: { shopName: 'Old', shopAddress: 'Sylhet', rating: 4.5 },
    });
  });

  it('saves the storefront profile form', async () => {
    const body = {
      name: 'Alice B',
      phone: '1',
      avatar: 'a',
      country: 'BD',
      state: 's',
      city: 'c',
      address: 'x',
    };
    const res = await http.patch(`/users/update-profile-info?email=${alice.email}`, body, alice);
    expect(res.json()).toMatchObject({
      fullName: 'Alice B',
      address: { country: 'BD', state: 's', city: 'c', address: 'x' },
    });
  });

  it.each(['edit-seller-status', 'edit-status'])(
    'takes the products of a blocked seller off the shop, and puts back only those (%s)',
    async (route) => {
      const shown = await makeProduct(ds, { sellerSlug: seller.slug });
      await makeProduct(ds, { sellerSlug: seller.slug, status: 'inactive' });
      const setStatus = (status: string) => http.patch(`/users/${route}/${seller.slug}`, { status }, admin);
      const onSale = async () =>
        (await http.get('/products')).json().allProductData.map((product: Product) => product.slug);

      await setStatus('inactive');
      expect(await users.findOneBy({ slug: seller.slug })).toMatchObject({ status: 'inactive' });
      expect(await onSale()).toEqual([]);
      await setStatus('active');
      expect(await onSale()).toEqual([shown.slug]);
    },
  );

  it('creates admins only for admins', async () => {
    const body = { email: 'new-admin@example.com', fullName: 'New Admin', role: 'buyer' };
    expect((await http.post('/users/add_admin', body, seller)).statusCode).toBe(403);
    expect((await http.post('/users/add_admin', body, admin)).json()).toMatchObject({
      role: 'admin',
      status: 'active',
    });
    expect((await http.post('/users/add_admin', body, admin)).statusCode).toBe(409);
  });

  it('emails new admins and approved sellers a link to choose their password', async () => {
    const mail = app.get<FakeMailService>(MailService);
    const created = { email: 'first-admin@example.com', fullName: 'New Admin' };
    await http.post('/users/add_admin', created, admin);
    expect(await mail.tokenFor(created.email, 'reset-password')).toEqual(expect.any(String));

    const { slug } = (await http.post('/users/seller_apply', application, alice)).json();
    expect(mail.sentTo(application.email)).toHaveLength(0);
    await http.patch(`/users/edit-seller-status/${slug}`, { status: 'active' }, admin);
    expect(await mail.tokenFor(application.email, 'reset-password')).toEqual(expect.any(String));
  });

  it('does not email a seller who already has a password', async () => {
    await http.patch(`/users/edit-seller-status/${seller.slug}`, { status: 'active' }, admin);
    expect(app.get<FakeMailService>(MailService).sentTo(seller.email)).toHaveLength(0);
  });

  it('never returns password hashes', async () => {
    const answers = await Promise.all([
      http.get('/users/customers', admin),
      http.get(`/users/private/${alice.slug}`, alice),
      http.get(`/users/${alice.email}`, alice),
      http.patch(`/users/profile/${alice.email}`, { fullName: 'A' }, alice),
      http.post('/users/seller_apply', application, alice),
    ]);
    for (const answer of answers) {
      expect(answer.statusCode).toBeLessThan(300);
      expect(answer.body).not.toContain('assword');
    }
  });

  it('removes an admin', async () => {
    const other = await makeUser(ds, { role: 'admin' });
    expect((await http.del(`/users/deleteAdmin/${other.slug}`, admin)).statusCode).toBe(200);
    expect(await users.countBy({ slug: other.slug })).toBe(0);
  });

  it('stops admins deleting or blocking themselves', async () => {
    expect((await http.del(`/users/deleteAdmin/${admin.slug}`, admin)).statusCode).toBe(409);
    expect((await http.del(`/users/${admin.slug}`, admin)).statusCode).toBe(409);
    const blocked = await http.patch(`/users/edit-status/${admin.slug}`, { status: 'inactive' }, admin);
    expect(blocked.statusCode).toBe(409);
  });

  it('answers 404 when changing someone who does not exist', async () => {
    expect((await http.patch('/users/edit-status/nobody', { status: 'active' }, admin)).statusCode).toBe(404);
  });
});
