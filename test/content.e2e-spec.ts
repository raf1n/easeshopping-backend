import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import { User } from '../src/modules/accounts/users/entities/user.entity';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';
import { makeCategory, makeProduct, makeSubCategory, makeUser } from './support/factories';
import { httpClient } from './support/http';

describe('content', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  let http: ReturnType<typeof httpClient>;
  let admin: User, alice: User;

  const create = async (url: string, body: object) => (await http.post(url, body, admin)).json();
  const slugsAt = async (url: string, user?: User) => {
    const answer = (await http.get(url, user)).json();
    return (answer.items ?? answer).map((row: { slug: string }) => row.slug);
  };

  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
    http = httpClient(app);
  });
  beforeEach(async () => {
    await resetDb(app);
    admin = await makeUser(ds, { role: 'admin' });
    alice = await makeUser(ds, { fullName: 'Alice' });
  });
  afterAll(() => app?.close());

  it.each([
    ['POST', '/blogs'],
    ['GET', '/blogs/for-admin'],
    ['PATCH', '/blogs/x'],
    ['DELETE', '/blogs/x'],
    ['POST', '/blogcategories'],
    ['GET', '/blogcategories'],
    ['GET', '/blog-comments'],
    ['PATCH', '/blog-comments/edit-status/x'],
    ['DELETE', '/blog-comments/x'],
    ['POST', '/slider'],
    ['GET', '/slider/admin'],
    ['DELETE', '/slider/x'],
    ['GET', '/advertisements'],
    ['PATCH', '/advertisements/x'],
    ['POST', '/flash-sale'],
    ['PUT', '/flash-sale/content'],
    ['GET', '/flash-sale'],
    ['PATCH', '/seo/home'],
    ['POST', '/popular-categories'],
    ['DELETE', '/featured-categories/x'],
    ['GET', '/mega-menu-categories'],
    ['DELETE', '/mega-menu-categories/x'],
  ] as const)('keeps %s %s for admins only', async (method, url) => {
    const send = { GET: http.get, DELETE: http.del }[method as string];
    const request = (user?: User) =>
      send ? send(url, user) : http[method.toLowerCase() as 'post' | 'patch' | 'put'](url, {}, user);
    expect((await request()).statusCode).toBe(401);
    expect((await request(alice)).statusCode).toBe(403);
  });

  describe('blogs', () => {
    const blog = (changes: object = {}) =>
      create('/blogs', { title: 'A post', status: 'active', ...changes });

    it('shows only active posts, newest first', async () => {
      const first = await blog();
      const second = await blog();
      await blog({ status: 'inactive' });
      expect(await slugsAt('/blogs')).toEqual([second.slug, first.slug]);
      expect((await http.get('/blogs?limit=1')).json()).toMatchObject({
        items: [{ slug: second.slug }],
        total: 2,
      });
      expect(await slugsAt('/blogs/for-admin', admin)).toHaveLength(3);
    });

    it('shows an inactive post to admins only', async () => {
      const { slug } = await blog({ status: 'inactive' });
      expect((await http.get(`/blogs/${slug}`)).body).not.toContain(slug);
      expect((await http.get(`/blogs/${slug}`, admin)).json()).toMatchObject({ slug });
    });

    it('filters by category', async () => {
      const news = await create('/blogcategories', { name: 'News', status: 'active' });
      const { slug } = await blog({ categorySlug: news.slug });
      await blog();
      expect(await slugsAt(`/blogs?categorySlug=${news.slug}`)).toEqual([slug]);
    });

    it('chooses which posts the home page shows', async () => {
      const { slug } = await blog({ isShowHomepage: true });
      expect(await blog()).toMatchObject({ isShowHomepage: false });
      expect(await slugsAt('/blogs?isShowHomepage=true')).toEqual([slug]);
    });

    it("shows the category's current name on its posts", async () => {
      const news = await create('/blogcategories', { name: 'News', status: 'active' });
      const { slug } = await blog({ categorySlug: news.slug });
      await http.patch(`/blogcategories/${news.slug}`, { name: 'Updates', status: 'inactive' }, admin);
      const category = { blogCategory: { name: 'Updates' } };
      expect((await http.get(`/blogs/${slug}`)).json()).toMatchObject(category);
      expect((await http.get('/blogs')).json()).toMatchObject({ items: [category] });
      expect((await http.get('/blogs/for-admin?search=post', admin)).json()).toMatchObject({
        items: [category],
      });
      expect(await slugsAt('/blogcategories/for-blog')).toEqual([]);
    });

    it.each(['blogs', 'blogcategories'])('changes only the status through %s/edit-status', async (route) => {
      const { slug } = await create(`/${route}`, { title: 'A post', name: 'News', status: 'active' });
      const url = `/${route}/edit-status/${slug}`;
      expect((await http.patch(url, { status: 'inactive' }, alice)).statusCode).toBe(403);
      expect((await http.patch(url, { status: 'gone' }, admin)).statusCode).toBe(400);
      const updated = await http.patch(url, { status: 'inactive', slug: 'changed' }, admin);
      expect(updated.json()).toMatchObject({ slug, status: 'inactive' });
    });

    it('answers 404 when an unknown post is changed or deleted', async () => {
      expect((await http.patch('/blogs/none', { title: 'x' }, admin)).statusCode).toBe(404);
      expect((await http.del('/blogs/none', admin)).statusCode).toBe(404);
    });
  });

  describe('blog comments', () => {
    let blogSlug: string;
    beforeEach(async () => {
      blogSlug = (await create('/blogs', { title: 'A post', status: 'active' })).slug;
    });
    const comment = (changes: object = {}, user: User | null = alice) =>
      http.post('/blog-comments', { blogSlug, name: 'Al', comment: 'Nice', ...changes }, user);

    it('needs a login, and stores the signed-in user whatever the body says', async () => {
      expect((await comment({}, null)).statusCode).toBe(401);
      const saved = (await comment({ userSlug: admin.slug, email: 'fake@example.com' })).json();
      expect(saved).toMatchObject({ userSlug: alice.slug, email: alice.email, name: 'Al' });
    });

    it('hides email addresses and hidden comments from visitors', async () => {
      const shown = (await comment()).json();
      const hidden = (await comment({ comment: 'Spam' })).json();
      await http.patch(`/blog-comments/edit-status/${hidden.slug}`, { status: 'inactive' }, admin);

      const response = await http.get(`/blog-comments/single-blog/${blogSlug}`);
      expect(response.json().items.map((row: { slug: string }) => row.slug)).toEqual([shown.slug]);
      expect(response.body).not.toContain(alice.email);
      expect(await slugsAt('/blog-comments?search=spam', admin)).toEqual([hidden.slug]);
    });

    it('cannot be added to a missing or inactive post', async () => {
      const draft = await create('/blogs', { title: 'Draft', status: 'inactive' });
      expect((await comment({ blogSlug: 'none' })).statusCode).toBe(404);
      expect((await comment({ blogSlug: draft.slug })).statusCode).toBe(404);
    });
  });

  it('shows active sliders in order, and accepts the serial as form text', async () => {
    const second = await create('/slider', { titleOne: 'B', serial: '2', status: 'active' });
    const first = await create('/slider', { titleOne: 'A', serial: '1', status: 'active' });
    const hidden = await create('/slider', { titleOne: 'C', serial: '3', status: 'inactive' });
    expect(first.serial).toBe(1);
    expect(await slugsAt('/slider')).toEqual([first.slug, second.slug]);
    expect(await slugsAt('/slider/admin?search=c', admin)).toEqual([hidden.slug]);
  });

  it('shows an advertisement to visitors only while it is active', async () => {
    const { slug } = await create('/advertisements', { adName: 'Slider Banner One', status: 'active' });
    const url = `/advertisements/home/${encodeURIComponent('Slider Banner One')}`;
    expect((await http.get(url)).json()).toMatchObject({ slug });
    await http.patch(`/advertisements/${slug}`, { status: 'inactive' }, admin);
    expect((await http.get(url)).body).not.toContain(slug);
    expect((await http.get(url.replace('/home', ''), admin)).json()).toMatchObject({ slug });
  });

  describe('flash sale', () => {
    it('lists active products on sale that customers can buy', async () => {
      const sale = async (values: object, status = 'active') => {
        const product = await makeProduct(ds, values);
        return create('/flash-sale', { productSlug: product.slug, status });
      };
      const shown = await sale({ productName: 'Red phone' });
      await sale({ productName: 'Hidden', status: 'inactive' });
      const paused = await sale({ productName: 'Blue phone' }, 'inactive');

      const visible = (await http.get('/flash-sale/user')).json();
      expect(visible).toHaveLength(1);
      expect(visible[0]).toMatchObject({ slug: shown.slug, productsData: { productName: 'Red phone' } });
      expect(await slugsAt('/flash-sale?search=blue', admin)).toEqual([paused.slug]);
    });

    it('refuses to add the same product twice', async () => {
      const { slug } = await makeProduct(ds);
      await create('/flash-sale', { productSlug: slug, status: 'active' });
      const again = await http.post('/flash-sale', { productSlug: slug, status: 'active' }, admin);
      expect(again.statusCode).toBe(409);
    });

    it('creates the banner content the first time it is saved, then updates it', async () => {
      const content = { name: 'flashcontnet', title: 'Sale', offer: '50', status: 'active' };
      await http.put('/flash-sale/content', content, admin);
      await http.put('/flash-sale/content', { ...content, title: 'Big sale' }, admin);
      expect((await http.get('/flash-sale/content/flashcontnet')).json()).toMatchObject({
        title: 'Big sale',
        offer: '50',
      });
      expect(await slugsAt('/flash-sale', admin)).toEqual([]);
    });
  });

  it('keeps one SEO record per topic', async () => {
    const seo = { topic: 'home', seoTitle: 'Home', seoDescription: 'Shop' };
    await create('/seo', seo);
    expect((await http.post('/seo', seo, admin)).statusCode).toBe(409);
    await http.patch('/seo/home', { seoTitle: 'Welcome' }, admin);
    expect((await http.get('/seo/home')).json()).toMatchObject({
      seoTitle: 'Welcome',
      seoDescription: 'Shop',
    });
    expect((await http.get('/seo')).json()).toHaveLength(1);
  });

  it.each(['/popular-categories', '/featured-categories'])('joins the category in %s', async (url) => {
    const { catSlug, catName } = await makeCategory(ds);
    expect(await create(url, { catSlug, catName })).toMatchObject({ catSlug, slug: expect.any(String) });
    const [row] = (await http.get(url)).json();
    expect(row).toMatchObject({ catSlug, categoriesData: { catName } });
    expect((await http.del(`${url}/${row.slug}`, admin)).statusCode).toBe(200);
    expect((await http.get(url)).json()).toEqual([]);
  });

  describe('mega menu', () => {
    const menu = async (serial: number, status = 'active') => {
      const { catSlug, catName } = await makeCategory(ds);
      const subs = [await makeSubCategory(ds, { catSlug }), await makeSubCategory(ds, { catSlug })];
      const subCatList = subs.map((sub) => ({ label: sub.subcatName, value: sub.slug }));
      return create('/mega-menu-categories', { catSlug, catName, serial, status, subCatList });
    };

    it('shows the first three active menus in order, with their subcategories', async () => {
      const [fourth, second, first, third] = [await menu(4), await menu(2), await menu(1), await menu(3)];
      await menu(0, 'inactive');
      const header = (await http.get('/mega-menu-categories/header')).json();
      expect(header.map((column: any) => column.categoriesData.catSlug)).toEqual(
        [first, second, third].map((row) => row.catSlug),
      );
      expect(header[0].subCatList.map((sub: any) => sub.slug)).toEqual(
        first.subCatList.map((option: any) => option.value),
      );
      expect((await http.get(`/mega-menu-categories/${fourth.slug}`)).json()).toMatchObject({
        subCatList: fourth.subCatList,
      });
    });

    it('replaces the subcategory list when it gets shorter', async () => {
      const row = await menu(1);
      const subCatList = row.subCatList.slice(1);
      const updated = await http.patch(`/mega-menu-categories/${row.slug}`, { subCatList }, admin);
      expect(updated.json().subCatList).toEqual(subCatList);
    });
  });
});
