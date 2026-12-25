import { JwtSigner } from '@nestjs/authentication';
import { Controller, Get } from '@nestjs/common';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource, type Repository } from 'typeorm';
import { OptionalAuth, Public, Roles } from '../src/common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../src/common/decorators/current-user.decorator';
import { MailService } from '../src/modules/mail/mail.service';
import { Password } from '../src/modules/accounts/auth/passwords/password.entity';
import { User } from '../src/modules/accounts/users/entities/user.entity';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';
import { makeUser } from './support/factories';
import type { FakeMailService } from './support/fakes';
import { httpClient } from './support/http';
import { PASSWORD } from './support/passwords';
import { validEnv } from './support/valid-env';

@Controller('test')
class AccessTestController {
  @Get('private')
  private(@CurrentUser() user: AuthUser) {
    return user;
  }

  @Roles('admin')
  @Get('admin')
  admin() {
    return { ok: true };
  }

  @Public()
  @Get('public')
  public() {
    return { ok: true };
  }

  @OptionalAuth()
  @Get('optional')
  optional(@CurrentUser() user?: AuthUser) {
    return { slug: user?.slug ?? null };
  }
}

@Roles('admin')
@Controller('test-staff')
class StaffTestController {
  @Get()
  staff() {
    return { ok: true };
  }

  @Public()
  @Get('public')
  public() {
    return { ok: true };
  }
}

describe('accounts and permissions', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  let users: Repository<User>;
  let mail: FakeMailService;
  let http: ReturnType<typeof httpClient>;

  const alice = { fullName: 'Alice', email: 'alice@example.com', password: PASSWORD };
  const register = (changes: object = {}) => http.post('/auth/register', { ...alice, ...changes });
  const verify = (token: string) => http.post('/auth/verify-email', { token });
  const login = (email: string, password = PASSWORD) => http.post('/auth/login', { email, password });
  const staffLogin = (email: string, password = PASSWORD) =>
    http.post('/auth/staff/login', { email, password });
  const refresh = (refreshToken: string) => http.post('/auth/refresh', { refreshToken });
  const forgotPassword = (email: string) => http.post('/auth/forgot-password', { email });
  const resetPassword = (token: string, password: string) =>
    http.post('/auth/reset-password', { token, password });
  const getAs = (accessToken: string, url = '/test/private') =>
    app.inject({ url, headers: { authorization: `Bearer ${accessToken}` } });

  beforeAll(async () => {
    app = await createTestApp([AccessTestController, StaffTestController]);
    ds = app.get(DataSource);
    users = ds.getRepository(User);
    mail = app.get(MailService);
    http = httpClient(app);
  });
  beforeEach(async () => {
    await resetDb(app);
    mail.outbox.length = 0;
  });
  afterEach(() => jest.restoreAllMocks());
  afterAll(() => app?.close());

  describe('sign-up', () => {
    it('creates an active customer who can log in after opening the emailed link', async () => {
      expect((await register({ role: 'admin', status: 'x', emailVerified: true })).statusCode).toBe(201);
      expect((await login(alice.email)).statusCode).toBe(403);

      expect((await verify(await mail.tokenFor(alice.email, 'verify-email'))).statusCode).toBe(201);
      expect((await login(alice.email)).json()).toMatchObject({
        accessToken: expect.any(String),
        refreshToken: expect.any(String),
        role: 'buyer',
        fullName: 'Alice',
        email: alice.email,
      });
      expect(await users.findOneBy({ email: alice.email })).toMatchObject({ status: 'active' });
    });

    it('signs the customer in when they open the emailed link', async () => {
      await register();
      const { session } = (await verify(await mail.tokenFor(alice.email, 'verify-email'))).json();
      expect(session).toMatchObject({ role: 'buyer', fullName: 'Alice', email: alice.email });
      expect((await getAs(session.accessToken)).json()).toMatchObject({ email: alice.email });
      expect((await refresh(session.refreshToken)).statusCode).toBe(201);
    });

    it.each([
      ['a blocked customer', { status: 'inactive' as const }],
      ['a seller', { role: 'seller' as const }],
      ['an admin', { role: 'admin' as const }],
    ])('confirms the address of %s without signing them in', async (_name, changes) => {
      await register();
      const token = await mail.tokenFor(alice.email, 'verify-email');
      await users.update({ email: alice.email }, changes);
      const confirmed = await verify(token);
      expect(confirmed.statusCode).toBe(201);
      expect(confirmed.json()).toEqual({ message: 'Your email address is confirmed' });
      expect(await users.findOneBy({ email: alice.email })).toMatchObject({ emailVerified: true });
    });

    it('accepts a verification link once', async () => {
      await register();
      const token = await mail.tokenFor(alice.email, 'verify-email');
      await verify(token);
      expect((await verify(token)).statusCode).toBe(400);
      expect((await verify('made-up')).statusCode).toBe(400);
    });

    it('sends another verification link on request', async () => {
      await register();
      const first = await mail.tokenFor(alice.email, 'verify-email');
      mail.outbox.length = 0;
      await http.post('/auth/resend-verification', { email: alice.email });
      const second = await mail.tokenFor(alice.email, 'verify-email');
      expect(second).not.toBe(first);
      expect((await verify(second)).statusCode).toBe(201);
    });

    it('answers the same for an address that has an account, and leaves that account alone', async () => {
      const owner = await makeUser(ds, { email: alice.email, fullName: 'Owner' });
      const taken = await register({ password: 'another password' });
      const free = await register({ email: 'free@example.com' });
      expect([taken.statusCode, taken.body]).toEqual([free.statusCode, free.body]);
      expect(await users.findOneBy({ slug: owner.slug })).toMatchObject({ fullName: 'Owner' });
      expect((await login(alice.email, 'another password')).statusCode).toBe(401);
      // The owner of the address is told how to get in.
      expect(await mail.tokenFor(alice.email, 'reset-password')).toEqual(expect.any(String));
    });

    it('creates one account when two sign-ups arrive together', async () => {
      const results = await Promise.all([register(), register({ email: 'ALICE@example.com' })]);
      expect(results.map((r) => r.statusCode)).toEqual([201, 201]);
      expect(await users.countBy({ email: alice.email })).toBe(1);
    });

    it.each([
      ['a short password', { password: 'short' }],
      ['an invalid email', { email: 'nope' }],
      ['a password that is not text', { password: { length: 20 } }],
    ])('refuses %s', async (_name, changes) => {
      expect((await register(changes)).statusCode).toBe(400);
    });
  });

  describe('login', () => {
    it('gives the same answer for a wrong password and an unknown email', async () => {
      await makeUser(ds, { email: alice.email });
      const wrong = await login(alice.email, 'wrong password');
      const unknown = await login('nobody@example.com');
      expect(wrong.statusCode).toBe(401);
      expect([unknown.statusCode, unknown.body]).toEqual([wrong.statusCode, wrong.body]);
    });

    it('ignores the case of the email', async () => {
      await makeUser(ds, { email: alice.email });
      expect((await login(' Alice@Example.com ')).statusCode).toBe(201);
    });

    it('keeps customers and staff on their own login pages', async () => {
      await makeUser(ds, { email: 's@example.com', role: 'seller' });
      await makeUser(ds, { email: 'a@example.com', role: 'admin' });
      await makeUser(ds, { email: 'b@example.com' });
      expect((await login('s@example.com')).statusCode).toBe(403);
      expect((await staffLogin('b@example.com')).statusCode).toBe(403);
      expect((await staffLogin('s@example.com')).json()).toMatchObject({ role: 'seller' });
      expect((await staffLogin('a@example.com')).json()).toMatchObject({ role: 'admin' });
    });

    it('refuses blocked customers and sellers who are not approved', async () => {
      await makeUser(ds, { email: 'b@example.com', status: 'inactive' });
      await makeUser(ds, { email: 's@example.com', role: 'seller', status: 'inactive' });
      expect((await login('b@example.com')).statusCode).toBe(403);
      expect((await staffLogin('s@example.com')).statusCode).toBe(403);
    });

    it('refuses an account that has no password yet', async () => {
      const { id: userId } = await makeUser(ds, { email: 's@example.com', role: 'seller' });
      await ds.getRepository(Password).delete({ userId });
      expect((await staffLogin('s@example.com')).statusCode).toBe(401);
    });

    it('limits password guesses per account, without locking out others', async () => {
      await makeUser(ds, { email: alice.email });
      await makeUser(ds, { email: 'bob@example.com' });
      for (let guess = 0; guess < 5; guess++) await login(alice.email, `guess number ${guess}`);
      expect((await login(alice.email)).statusCode).toBe(429);
      expect((await login('bob@example.com')).statusCode).toBe(201);
    });
  });

  describe('sessions', () => {
    const signIn = async () => {
      await makeUser(ds, { email: alice.email });
      return (await login(alice.email)).json();
    };

    it('issues an access token that works', async () => {
      const { accessToken } = await signIn();
      expect((await getAs(accessToken)).json()).toMatchObject({ email: alice.email, role: 'buyer' });
    });

    it('renews a session, and ends it when a spent refresh token is used again', async () => {
      const { refreshToken } = await signIn();
      const renewed = (await refresh(refreshToken)).json();
      expect((await getAs(renewed.accessToken)).statusCode).toBe(200);
      expect((await refresh(refreshToken)).statusCode).toBe(401);
      expect((await refresh(renewed.refreshToken)).statusCode).toBe(401);
    });

    it('does not renew the session of a blocked user', async () => {
      const { refreshToken } = await signIn();
      await users.update({ email: alice.email }, { status: 'inactive' });
      expect((await refresh(refreshToken)).statusCode).toBe(401);
    });

    it('logs out one device', async () => {
      const phone = await signIn();
      const laptop = (await login(alice.email)).json();
      expect((await http.post('/auth/logout', { refreshToken: phone.refreshToken })).statusCode).toBe(201);
      expect((await refresh(phone.refreshToken)).statusCode).toBe(401);
      expect((await refresh(laptop.refreshToken)).statusCode).toBe(201);
    });

    it('rejects expired, forged and malformed tokens', async () => {
      const { id } = await makeUser(ds);
      const signer = (key: string, now = Date.now()) =>
        new JwtSigner({ key, issuer: validEnv.API_URL, audience: validEnv.API_URL, now: () => now });
      const valid = signer(validEnv.JWT_SECRET_KEY).sign({ sub: id });
      const expired = signer(validEnv.JWT_SECRET_KEY, Date.now() - 3_600_000).sign({ sub: id });
      const forged = signer('x'.repeat(32)).sign({ sub: id });
      expect((await getAs(valid)).statusCode).toBe(200);
      for (const token of [expired, forged, 'nonsense']) expect((await getAs(token)).statusCode).toBe(401);
    });

    it('stops deleted and blocked users at once', async () => {
      const user = await makeUser(ds);
      expect((await http.get('/test/private', user)).statusCode).toBe(200);
      await users.update({ slug: user.slug }, { status: 'inactive' });
      expect((await http.get('/test/private', user)).statusCode).toBe(401);
      await users.delete({ slug: user.slug });
      expect((await http.get('/test/private', user)).statusCode).toBe(401);
    });
  });

  describe('forgotten password', () => {
    it('sets a new password once, verifies the address and signs out every device', async () => {
      await makeUser(ds, { email: alice.email });
      const { refreshToken } = (await login(alice.email)).json();
      await users.update({ email: alice.email }, { emailVerified: false });

      await forgotPassword(alice.email);
      const token = await mail.tokenFor(alice.email, 'reset-password');
      expect((await resetPassword(token, 'a new password')).statusCode).toBe(201);
      expect((await resetPassword(token, 'a third password')).statusCode).toBe(400);

      expect((await login(alice.email)).statusCode).toBe(401);
      expect((await login(alice.email, 'a new password')).statusCode).toBe(201);
      expect((await refresh(refreshToken)).statusCode).toBe(401);
    });

    it('answers the same for unknown addresses, and does not help blocked users back in', async () => {
      await makeUser(ds, { email: alice.email });
      await makeUser(ds, { email: 'blocked@example.com', status: 'inactive' });
      const blocked = await forgotPassword('blocked@example.com');
      const unknown = await forgotPassword('nobody@example.com');
      const known = await forgotPassword(alice.email);
      expect([blocked.body, unknown.body]).toEqual([known.body, known.body]);
      await mail.tokenFor(alice.email, 'reset-password');
      expect(mail.outbox.map(({ to }) => to)).toEqual([alice.email]);
    });

    it('does not spend the link on a password that is too short', async () => {
      await makeUser(ds, { email: alice.email });
      await forgotPassword(alice.email);
      const token = await mail.tokenFor(alice.email, 'reset-password');
      expect((await resetPassword(token, 'short')).statusCode).toBe(400);
      expect((await resetPassword(token, 'long enough now')).statusCode).toBe(201);
    });

    it('limits how many emails one address can be sent', async () => {
      for (let i = 0; i < 3; i++) expect((await forgotPassword(alice.email)).statusCode).toBe(201);
      expect((await forgotPassword(alice.email)).statusCode).toBe(429);
    });
  });

  describe('changing the password', () => {
    const change = (user: User, currentPassword: string, newPassword = 'a new password') =>
      http.post('/auth/change-password', { currentPassword, newPassword }, user);

    it('keeps this device signed in and signs out the others', async () => {
      const user = await makeUser(ds, { email: alice.email });
      const other = (await login(alice.email)).json();
      const changed = await change(user, PASSWORD);
      expect(changed.statusCode).toBe(201);
      expect((await refresh(changed.json().refreshToken)).statusCode).toBe(201);
      expect((await refresh(other.refreshToken)).statusCode).toBe(401);
      expect((await login(alice.email, 'a new password')).statusCode).toBe(201);
    });

    it('needs the current password and a login', async () => {
      const user = await makeUser(ds);
      expect((await change(user, 'wrong password')).statusCode).toBe(400);
      expect((await change(null, PASSWORD)).statusCode).toBe(401);
    });
  });

  describe('permissions', () => {
    it('requires login on routes that are not public', async () => {
      expect((await http.get('/test/private')).statusCode).toBe(401);
      expect((await http.get('/test/public')).statusCode).toBe(200);
    });

    it('checks roles', async () => {
      const admin = await makeUser(ds, { role: 'admin' });
      const buyer = await makeUser(ds);
      for (const url of ['/test/admin', '/test-staff']) {
        expect((await http.get(url)).statusCode).toBe(401);
        expect((await http.get(url, buyer)).statusCode).toBe(403);
        expect((await http.get(url, admin)).statusCode).toBe(200);
      }
      expect((await http.get('/test-staff/public')).statusCode).toBe(200);
    });

    it('knows who is calling a route with optional login, and refuses a bad token there', async () => {
      const user = await makeUser(ds);
      expect((await http.get('/test/optional', user)).json()).toEqual({ slug: user.slug });
      expect((await http.get('/test/optional')).json()).toEqual({ slug: null });
      expect((await getAs('bad', '/test/optional')).statusCode).toBe(401);
    });
  });
});
