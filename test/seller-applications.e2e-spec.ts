import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource, type Repository } from 'typeorm';
import { User } from '../src/modules/accounts/users/entities/user.entity';
import { MailService } from '../src/modules/mail/mail.service';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';
import { makeUser } from './support/factories';
import type { FakeMailService } from './support/fakes';
import { httpClient } from './support/http';
import { PASSWORD } from './support/passwords';

describe('seller applications', () => {
  let app: NestNodeApplication;
  let http: ReturnType<typeof httpClient>;
  let mail: FakeMailService;
  let users: Repository<User>;
  let admin: User, alice: User, bob: User;

  const form = {
    email: 'shop@example.com',
    fullName: 'Shop Owner',
    phone: '123',
    shop: { shopName: 'My shop', shopAddress: 'Dhaka' },
  };
  const apply = (user: User, changes: object = {}) =>
    http.post('/seller-applications', { ...form, ...changes }, user);
  const decide = (slug: string, status: string, user = admin) =>
    http.patch(`/seller-applications/${slug}`, { status }, user);

  beforeAll(async () => {
    app = await createTestApp();
    http = httpClient(app);
    mail = app.get(MailService);
    users = app.get(DataSource).getRepository(User);
  });
  beforeEach(async () => {
    await resetDb(app);
    mail.outbox.length = 0;
    const ds = app.get(DataSource);
    admin = await makeUser(ds, { role: 'admin' });
    alice = await makeUser(ds);
    bob = await makeUser(ds);
  });
  afterAll(() => app?.close());

  it('keeps an application apart from accounts until it is approved', async () => {
    const res = await apply(alice, { status: 'approved', role: 'admin' });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ ...form, status: 'pending', userSlug: alice.slug });
    expect(await users.existsBy({ email: form.email })).toBe(false);
    expect((await http.get('/seller-applications/mine', alice)).json()).toMatchObject({ status: 'pending' });
  });

  it('leaves the address free for its real owner', async () => {
    await apply(alice, { email: 'victim@example.com' });
    const signUp = { fullName: 'Victim', email: 'victim@example.com', password: PASSWORD };
    await http.post('/auth/register', signUp);
    expect(await mail.tokenFor('victim@example.com', 'verify-email')).toEqual(expect.any(String));
  });

  it('does not reveal that an address has an account', async () => {
    expect((await apply(alice, { email: bob.email })).statusCode).toBe(201);
  });

  it('asks for another address than the one the customer logs in with', async () => {
    const res = await apply(alice, { email: alice.email.toUpperCase() });
    expect(res.statusCode).toBe(400);
    expect(res.json().message).toMatch(/another email address/);
  });

  it('allows one application per customer, and a new one after a refusal', async () => {
    const { slug } = (await apply(alice)).json();
    expect((await apply(alice, { email: 'second@example.com' })).statusCode).toBe(409);
    expect((await decide(slug, 'rejected')).json().status).toBe('rejected');
    const again = (await apply(alice, { email: 'second@example.com' })).json();
    expect(again).toMatchObject({ slug, status: 'pending', email: 'second@example.com' });
  });

  it('creates the seller on approval, and emails a link to choose a password', async () => {
    const { slug } = (await apply(alice)).json();
    expect((await decide(slug, 'approved')).json().status).toBe('approved');
    expect(await users.findOneByOrFail({ email: form.email })).toMatchObject({
      role: 'seller',
      status: 'active',
      userEmail: alice.email,
      shop: form.shop,
    });
    expect(await mail.tokenFor(form.email, 'reset-password')).toEqual(expect.any(String));
    expect((await decide(slug, 'approved')).statusCode).toBe(409);
    expect((await apply(alice)).statusCode).toBe(409);
  });

  it('tells the admin when the address already has an account', async () => {
    const { slug } = (await apply(alice, { email: bob.email })).json();
    expect((await decide(slug, 'approved')).statusCode).toBe(409);
    expect((await http.get('/seller-applications/mine', alice)).json().status).toBe('pending');
  });

  it('is for signed-in customers, and decisions are for admins', async () => {
    const { slug } = (await apply(alice)).json();
    expect((await http.post('/seller-applications', form)).statusCode).toBe(401);
    expect((await decide(slug, 'approved', alice)).statusCode).toBe(403);
    expect((await http.get('/seller-applications', alice)).statusCode).toBe(403);
    const listed = (await http.get('/seller-applications?status=pending', admin)).json();
    expect(listed).toMatchObject({ total: 1, items: [{ slug }] });
  });

  it('needs the details of the shop', async () => {
    expect((await apply(alice, { shop: undefined })).statusCode).toBe(400);
    expect((await apply(alice, { shop: { shopAddress: 'Dhaka' } })).statusCode).toBe(400);
  });
});
