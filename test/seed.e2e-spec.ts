import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import { seedAdmin } from '../src/database/seeds/seed-admin';
import { seedDemo } from '../src/database/seeds/seed-demo';
import { Advertisement } from '../src/modules/content/advertisements/entities/advertisement.entity';
import { Seo } from '../src/modules/content/seo/entities/seo.entity';
import { User } from '../src/modules/accounts/users/entities/user.entity';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';
import { makeUser } from './support/factories';
import { httpClient } from './support/http';

describe('sample data', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  const countAll = () =>
    Promise.all(ds.entityMetadatas.map(async ({ name }) => [name, await ds.getRepository(name).count()]));

  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
  });
  beforeEach(() => resetDb(app));
  afterAll(() => app?.close());

  it('can be run twice without duplicates', async () => {
    await seedAdmin(ds, 'admin@example.com');
    await seedDemo(ds);
    const before = await countAll();
    await seedAdmin(ds, 'Admin@Example.com');
    await seedDemo(ds);
    expect(await countAll()).toEqual(before);
    expect(await ds.getRepository(User).countBy({ role: 'admin' })).toBe(1);
  });

  it('makes an existing customer the admin', async () => {
    const { slug } = await makeUser(ds, { email: 'me@example.com', status: 'inactive' });
    await seedAdmin(ds, 'me@example.com');
    const user = await ds.getRepository(User).findOneByOrFail({ slug });
    expect(user).toMatchObject({ role: 'admin', status: 'active' });
  });

  it('gives the admin a password when one is set, and otherwise keeps theirs', async () => {
    const http = httpClient(app);
    const login = async (password: string) =>
      (await http.post('/auth/staff/login', { email: 'admin@example.com', password })).statusCode;
    await seedAdmin(ds, 'admin@example.com', 'first password');
    expect(await login('first password')).toBe(201);
    await seedAdmin(ds, 'admin@example.com');
    expect(await login('first password')).toBe(201);
  });

  it('creates the rows that admin screens can edit but not add', async () => {
    await seedAdmin(ds, 'admin@example.com');
    expect(await ds.getRepository(Advertisement).countBy({ status: 'inactive' })).toBe(4);
    expect(await ds.getRepository(Seo).count()).toBeGreaterThan(0);
  });

  it('fills every section of the home page and the shop', async () => {
    await seedAdmin(ds, 'admin@example.com');
    await seedDemo(ds);
    const http = httpClient(app);
    const home = (await http.get('/home')).json();
    for (const [section, content] of Object.entries(home)) {
      expect({ section, isEmpty: !content || (Array.isArray(content) && !content.length) }).toEqual({
        section,
        isEmpty: false,
      });
    }
    const shop = (await http.get('/products')).json();
    expect((await http.get('/products/filter')).json().total).toBe(20);
    for (const products of Object.values<unknown[]>(shop)) expect(products.length).toBeGreaterThan(0);
    expect((await http.get('/flash-sale/user')).json().length).toBeGreaterThan(0);
    expect((await http.get('/mega-menu-categories/header')).json()).toHaveLength(3);
  });

  it('keeps an advertisement that an admin has already designed', async () => {
    await seedDemo(ds);
    const ads = ds.getRepository(Advertisement);
    await ads.update({ adName: 'Slider Banner One' }, { titleOne: 'Mine' });
    await seedDemo(ds);
    expect(await ads.findOneByOrFail({ adName: 'Slider Banner One' })).toMatchObject({ titleOne: 'Mine' });
  });

  it('refuses to add demo data in production', async () => {
    const environment = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      await expect(seedDemo(ds)).rejects.toThrow('production');
    } finally {
      process.env.NODE_ENV = environment;
    }
  });
});
