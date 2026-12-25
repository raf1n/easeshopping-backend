import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import type { User } from '../src/modules/accounts/users/entities/user.entity';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';
import { makeUser } from './support/factories';
import { httpClient } from './support/http';

describe('records that do not exist', () => {
  let app: NestNodeApplication;
  let http: ReturnType<typeof httpClient>;
  let admin: User;

  beforeAll(async () => {
    app = await createTestApp();
    http = httpClient(app);
    await resetDb(app);
    admin = await makeUser(app.get(DataSource), { role: 'admin' });
  });
  afterAll(() => app?.close());

  it.each([
    '/advertisements',
    '/blogcategories',
    '/blogs',
    '/brands',
    '/categories',
    '/coupon',
    '/mega-menu-categories',
    '/orders',
    '/products',
    '/seo',
    '/slider',
    '/sub-categories',
    '/users',
    '/users/private',
    '/withdraw-methods',
  ])('answers 404 for %s', async (url) => {
    expect((await http.get(`${url}/missing`, admin)).statusCode).toBe(404);
  });
});
