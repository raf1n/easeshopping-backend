import { Controller, Get } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import { Public, Roles } from '../src/common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../src/common/decorators/current-user.decorator';
import { IdentityVerifier } from '../src/modules/auth/identity-verifier';
import { User } from '../src/modules/users/entities/user.entity';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';
import { makeUser } from './support/factories';
import type { FakeIdentityVerifier } from './support/fakes';
import { httpClient } from './support/http';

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
  public(@CurrentUser() user?: AuthUser) {
    return { slug: user?.slug ?? null };
  }
}

describe('login and permissions', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  let identity: FakeIdentityVerifier;
  let http: ReturnType<typeof httpClient>;
  const login = (body: object) => http.post('/users/login', body);
  const sellerLogin = (body: object) => http.post('/users/seller/login', body);

  beforeAll(async () => {
    app = await createTestApp([AccessTestController]);
    ds = app.get(DataSource);
    identity = app.get(IdentityVerifier);
    http = httpClient(app);
  });
  beforeEach(() => resetDb(app));
  afterAll(() => app?.close());

  it('uses the email from the token, not the body', async () => {
    await makeUser(ds, { email: 'victim@example.com' });
    identity.accept('t1', 'attacker@example.com');
    const res = await login({ token: 't1', tokenType: 'google', email: 'victim@example.com' });
    expect(res.statusCode).toBe(201);
    expect(res.json().email).toBe('attacker@example.com');
  });

  it('creates new customers as active buyers, whatever the body says', async () => {
    identity.accept('t2', 'new@example.com');
    const res = await login({
      token: 't2',
      tokenType: 'google',
      role: 'admin',
      status: 'x',
      fullName: 'New Person',
    });
    expect(res.json()).toMatchObject({
      role: 'buyer',
      fullName: 'New Person',
      access_token: expect.any(String),
    });
    expect(await ds.getRepository(User).findOneBy({ email: 'new@example.com' })).toMatchObject({
      status: 'active',
    });
  });

  it('does not create or promote users through seller login', async () => {
    identity.accept('t3', 'nobody@example.com');
    const res = await sellerLogin({ token: 't3', tokenType: 'email', role: 'admin' });
    expect(res.json()).toMatchObject({ access_token: null, role: null });
    expect(await ds.getRepository(User).countBy({ email: 'nobody@example.com' })).toBe(0);
  });

  it('answers an unverified sign-up without an error', async () => {
    const res = await login({ token: 'unverified', tokenType: 'email', email: 'n@example.com' });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toEqual({ slug: null, access_token: null, role: null });
  });

  it('tells users which login page their account belongs to, without signing them in', async () => {
    await makeUser(ds, { email: 's@example.com', role: 'seller' });
    await makeUser(ds, { email: 'b@example.com', role: 'buyer' });
    identity.accept('s', 's@example.com');
    identity.accept('b', 'b@example.com');
    expect((await login({ token: 's', tokenType: 'email' })).json()).toMatchObject({
      role: 'seller',
      access_token: null,
    });
    expect((await sellerLogin({ token: 'b', tokenType: 'email' })).json()).toMatchObject({
      role: 'buyer',
      access_token: null,
    });
  });

  it('does not sign in a seller who is not approved', async () => {
    const seller = await makeUser(ds, { role: 'seller', status: 'inactive' });
    identity.accept('i', seller.email);
    expect((await sellerLogin({ token: 'i', tokenType: 'email' })).json().access_token).toBeNull();
  });

  it('creates one account when two first logins arrive together', async () => {
    identity.accept('twice', 'twice@example.com');
    const body = { token: 'twice', tokenType: 'google' };
    const results = await Promise.all([login(body), login(body)]);
    expect(results.map((r) => r.statusCode)).toEqual([201, 201]);
    expect(results[0].json().slug).toBe(results[1].json().slug);
  });

  it('issues a token that works', async () => {
    identity.accept('ok', 'ok@example.com');
    const { access_token } = (await login({ token: 'ok', tokenType: 'google' })).json();
    const res = await app.inject({
      url: '/test/private',
      headers: { authorization: `Bearer ${access_token}` },
    });
    expect(res.json()).toMatchObject({ email: 'ok@example.com', role: 'buyer' });
  });

  it('requires login on routes that are not public', async () => {
    expect((await http.get('/test/private')).statusCode).toBe(401);
  });

  it('rejects expired and forged tokens', async () => {
    const user = await makeUser(ds);
    const expired = app.get(JwtService).sign({ sub: user.id }, { expiresIn: -1 });
    const forged = new JwtService({ secret: 'x'.repeat(32) }).sign({ sub: user.id });
    for (const token of [expired, forged, 'nonsense']) {
      const res = await app.inject({
        url: '/test/private',
        headers: { authorization: `Bearer ${token}` },
      });
      expect(res.statusCode).toBe(401);
    }
  });

  it('stops deleted and blocked users at once', async () => {
    const user = await makeUser(ds);
    await ds.getRepository(User).update({ slug: user.slug }, { status: 'inactive' });
    expect((await http.get('/test/private', user)).statusCode).toBe(401);
    await ds.getRepository(User).delete({ slug: user.slug });
    expect((await http.get('/test/private', user)).statusCode).toBe(401);
  });

  it('checks roles', async () => {
    expect((await http.get('/test/admin', await makeUser(ds))).statusCode).toBe(403);
    expect((await http.get('/test/admin', await makeUser(ds, { role: 'admin' }))).statusCode).toBe(200);
  });

  it('knows who is calling a public route, and ignores a bad token there', async () => {
    const user = await makeUser(ds);
    expect((await http.get('/test/public', user)).json()).toEqual({ slug: user.slug });
    const res = await app.inject({ url: '/test/public', headers: { authorization: 'Bearer bad' } });
    expect(res.json()).toEqual({ slug: null });
  });
});
