import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import { Category } from '../src/modules/catalog/categories/entities/category.entity';
import { Product } from '../src/modules/catalog/products/entities/product.entity';
import { User } from '../src/modules/accounts/users/entities/user.entity';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';
import { makeBrand, makeCategory, makeProduct, makeSubCategory, makeUser } from './support/factories';
import { httpClient } from './support/http';

describe('catalogue', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  let http: ReturnType<typeof httpClient>;
  let admin: User, seller: User, otherSeller: User, buyer: User;
  let phones: Category;
  let productBody: Record<string, unknown>;

  const slugsOf = (products: Product[]) => products.map((product) => product.slug);

  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
    http = httpClient(app);
  });
  beforeEach(async () => {
    await resetDb(app);
    admin = await makeUser(ds, { role: 'admin' });
    seller = await makeUser(ds, {
      role: 'seller',
      userEmail: 'owner@example.com',
      shop: { shopName: 'Best Shop' },
    });
    otherSeller = await makeUser(ds, { role: 'seller' });
    buyer = await makeUser(ds);
    phones = await makeCategory(ds, { catSlug: 'phones_1', catName: 'Phones' });
    productBody = {
      productName: 'Blue Phone',
      catSlug: phones.catSlug,
      price: 199.99,
      offerPrice: null,
      description: 'A phone',
      imageURL: ['https://example.com/a.png'],
      stock: 0,
      weight: 1.5,
      seoTitle: '',
      seoDescription: '',
    };
  });
  afterAll(() => app?.close());

  describe('categories, subcategories and brands', () => {
    it('lets admins manage categories', async () => {
      const body = { catName: 'Laptops', catImage: 'https://example.com/a.png', catStatus: 'active' };
      expect((await http.post('/categories', body, admin)).json()).toMatchObject(body);
      const [created] = (await http.get('/categories/admin?search=lap', admin)).json();
      expect(created).toMatchObject(body);

      const url = `/categories/${created.catSlug}`;
      expect((await http.patch(url, { catStatus: 'inactive' }, admin)).json().catStatus).toBe('inactive');
      expect((await http.get('/categories')).json()).toHaveLength(1);
      expect((await http.del(url, admin)).statusCode).toBe(200);
      expect((await http.del(url, admin)).statusCode).toBe(404);
    });

    it('keeps a category that still has products', async () => {
      await makeProduct(ds, { catSlug: phones.catSlug });
      expect((await http.del(`/categories/${phones.catSlug}`, admin)).statusCode).toBe(409);
    });

    it('lists subcategories with the name of their category', async () => {
      const laptops = await makeCategory(ds, { catName: 'Laptops' });
      const body = { catSlug: phones.catSlug, subcatName: 'Android', subcatStatus: 'active' };
      expect((await http.post('/sub-categories', body, admin)).json()).toMatchObject(body);
      await makeSubCategory(ds, { catSlug: laptops.catSlug, subcatName: 'Gaming' });

      const listed = (await http.get('/sub-categories/admin?sortBy=catName&sortType=asc', admin)).json();
      expect(listed).toMatchObject([
        { subcatName: 'Gaming', catName: 'Laptops' },
        { subcatName: 'Android', catName: 'Phones', catSlug: phones.catSlug },
      ]);
    });

    it('lets admins manage brands', async () => {
      const created = (
        await http.post('/brands', { name: 'Acme', logo: 'a.png', status: 'active' }, admin)
      ).json();
      expect(created).toMatchObject({ name: 'Acme', slug: expect.stringMatching(/^acme_/) });
      await makeBrand(ds, { status: 'inactive' });
      expect((await http.get('/brands/allbrands')).json()).toHaveLength(1);
      expect((await http.get('/brands?search=ACM', admin)).json()).toHaveLength(1);
      const renamed = await http.patch(`/brands/${created.slug}`, { name: 'Zed' }, admin);
      expect(renamed.json()).toMatchObject({ name: 'Zed', slug: created.slug });
    });

    it.each([
      ['/categories', { catName: 'x' }],
      ['/sub-categories', { catSlug: 'phones_1', subcatName: 'x' }],
      ['/brands', { name: 'x' }],
    ])('keeps changes to %s for admins', async (url, body) => {
      expect((await http.post(url, body)).statusCode).toBe(401);
      expect((await http.post(url, body, seller)).statusCode).toBe(403);
    });
  });

  describe('creating and changing products', () => {
    it('stores blank optional references as null', async () => {
      const res = await http.post('/products', { ...productBody, subCatSlug: '', brandSlug: '' }, admin);
      expect(res.json()).toMatchObject({
        subCatSlug: null,
        brandSlug: null,
        price: 199.99,
        approvalStatus: 'approved',
        addedBy: 'admin',
      });
    });

    it('forces ownership and approval on seller products', async () => {
      const claims = {
        sellerSlug: otherSeller.slug,
        addedBy: 'admin',
        approvalStatus: 'approved',
        rating: 5,
        isFeatured: true,
      };
      const res = await http.post('/products', { ...productBody, ...claims }, seller);
      expect(res.json()).toMatchObject({
        sellerSlug: seller.slug,
        addedBy: 'seller',
        approvalStatus: 'pending',
        rating: 0,
        isFeatured: false,
      });
    });

    it('stops customers creating products', async () => {
      expect((await http.post('/products', productBody, buyer)).statusCode).toBe(403);
    });

    it.each([{ price: -1 }, { price: 1e12 }, { stock: 1.5 }, { productName: '' }, { catSlug: '' }])(
      'rejects %j',
      async (change) => {
        expect((await http.post('/products', { ...productBody, ...change }, admin)).statusCode).toBe(400);
      },
    );

    it('refuses an offer that costs more than the normal price', async () => {
      const res = await http.post('/products', { ...productBody, price: 100, offerPrice: 120 }, admin);
      expect(res.statusCode).toBe(400);
      const product = await makeProduct(ds, { price: 100, offerPrice: 80 });
      expect((await http.patch(`/products/${product.slug}`, { price: 70 }, admin)).statusCode).toBe(400);
      const both = { price: 70, offerPrice: 60 };
      expect((await http.patch(`/products/${product.slug}`, both, admin)).json()).toMatchObject(both);
    });

    it('lets sellers change only their own products, and not the protected fields', async () => {
      const own = await makeProduct(ds, { sellerSlug: seller.slug, approvalStatus: 'pending' });
      const other = await makeProduct(ds, { sellerSlug: otherSeller.slug });
      const houseProduct = await makeProduct(ds);
      expect((await http.patch(`/products/${other.slug}`, { price: 1 }, seller)).statusCode).toBe(403);
      expect((await http.patch(`/products/${houseProduct.slug}`, { price: 1 }, seller)).statusCode).toBe(403);
      expect((await http.del(`/products/${other.slug}`, seller)).statusCode).toBe(403);

      const change = { price: 5, approvalStatus: 'approved', isPopular: true };
      expect((await http.patch(`/products/${own.slug}`, change, seller)).json()).toMatchObject({
        price: 5,
        approvalStatus: 'pending',
        isPopular: false,
      });
      expect((await http.patch(`/products/${own.slug}`, change, admin)).json()).toMatchObject(change);
      expect((await http.del(`/products/${own.slug}`, seller)).statusCode).toBe(200);
    });
  });

  describe('editing an approved product', () => {
    let approved: Product;
    beforeEach(async () => {
      approved = await makeProduct(ds, { sellerSlug: seller.slug, addedBy: 'seller' });
    });
    const statusAfter = async (change: object, user: User) =>
      (await http.patch(`/products/${approved.slug}`, change, user)).json().approvalStatus;

    it.each([
      { productName: 'Something else' },
      { description: 'New text' },
      { imageURL: ['https://example.com/b.png'] },
      { catSlug: 'phones_1' },
    ])('needs approval again when its seller changes %j', async (change) => {
      expect(await statusAfter(change, seller)).toBe('pending');
    });

    it('stays approved when its seller changes only the price, or an admin changes it', async () => {
      const { productName, description, imageURL, catSlug } = approved;
      const sameText = { productName, description, imageURL, catSlug };
      expect(await statusAfter({ ...sameText, price: 90, status: 'inactive' }, seller)).toBe('approved');
      expect(await statusAfter({ productName: 'Something else' }, admin)).toBe('approved');
    });
  });

  describe('browsing products', () => {
    it('groups the products shown in the shop', async () => {
      const featured = await makeProduct(ds, { isFeatured: true });
      const popular = await makeProduct(ds, { isPopular: true });
      await makeProduct(ds, { isFeatured: true, status: 'inactive' });
      await makeProduct(ds, { isFeatured: true, approvalStatus: 'pending' });

      const lists = (await http.get('/products')).json();
      expect(slugsOf(lists.featuredProducts)).toEqual([featured.slug]);
      expect(slugsOf(lists.popularProducts)).toEqual([popular.slug]);
      expect(lists).not.toHaveProperty('allProductData');
      expect(lists).toMatchObject({ topProducts: [], bestProducts: [], newProducts: [] });
    });

    it('filters with the storefront query format', async () => {
      const laptops = await makeCategory(ds, { catSlug: 'laptops_1' });
      const cheap = await makeProduct(ds, { catSlug: phones.catSlug, isFeatured: true, price: 400 });
      const onOffer = await makeProduct(ds, {
        catSlug: laptops.catSlug,
        isFeatured: true,
        price: 900,
        offerPrice: 450,
      });
      await makeProduct(ds, { isFeatured: true });
      await makeProduct(ds, { catSlug: phones.catSlug });
      await makeProduct(ds, { catSlug: phones.catSlug, isFeatured: true, price: 900 });

      const url =
        '/products/filter?search=&categories=%20PHONES%20laptops&subCategory=&brands=&highlight=isFeatured&min=0&max=500';
      const res = (await http.get(url)).json();
      expect(res.total).toBe(2);
      expect(slugsOf(res.items).sort()).toEqual([cheap.slug, onOffer.slug].sort());
    });

    it('filters by the price that customers pay', async () => {
      await makeProduct(ds, { price: 900, offerPrice: 450 });
      const full = await makeProduct(ds, { price: 900, offerPrice: 0 });
      const res = (await http.get('/products/filter?min=800&max=1000')).json();
      expect(slugsOf(res.items)).toEqual([full.slug]);
    });

    it('returns one page of the results, with the total count', async () => {
      const [, second] = [await makeProduct(ds), await makeProduct(ds), await makeProduct(ds)];
      const res = (await http.get('/products/filter?page=1&limit=1')).json();
      expect(res.total).toBe(3);
      expect(slugsOf(res.items)).toEqual([second.slug]);
    });

    it('returns 20 products when the request does not say how many', async () => {
      const { catSlug } = phones;
      await Promise.all(Array.from({ length: 21 }, () => makeProduct(ds, { catSlug, isFeatured: true })));
      const res = (await http.get('/products/filter')).json();
      expect(res.items).toHaveLength(20);
      expect(res.total).toBe(21);
      expect((await http.get('/products')).json().featuredProducts).toHaveLength(12);
    });

    it.each(['page=-1', 'page=x', 'limit=0', 'limit=101', 'page=99999999999999999999'])(
      'rejects %s',
      async (query) => {
        expect((await http.get(`/products/filter?${query}`)).statusCode).toBe(400);
      },
    );

    it('filters by name, brand and subcategory', async () => {
      const brand = await makeBrand(ds, { slug: 'acme_1' });
      const sub = await makeSubCategory(ds, { catSlug: phones.catSlug });
      const match = await makeProduct(ds, {
        productName: '100% Cotton',
        catSlug: phones.catSlug,
        brandSlug: brand.slug,
        subCatSlug: sub.slug,
      });
      await makeProduct(ds, { productName: '100 Cotton', brandSlug: brand.slug });
      const url = `/products/filter?search=100%25&categories=&subCategory=${sub.slug}&brands=%20acme&highlight=&min=0&max=15000`;
      expect(slugsOf((await http.get(url)).json().items)).toEqual([match.slug]);
    });

    it('rejects an unknown highlight', async () => {
      expect((await http.get('/products/filter?highlight=price&min=0&max=9')).statusCode).toBe(400);
    });

    it('filters the products of one shop without exposing private seller data', async () => {
      const own = await makeProduct(ds, { sellerSlug: seller.slug });
      await makeProduct(ds, { sellerSlug: otherSeller.slug });
      const res = (await http.get(`/products/filter-by-shop/${seller.slug}?search=&min=0&max=15000`)).json();
      expect(res).toMatchObject({ total: 1, items: [{ slug: own.slug }] });
      expect(res.sellerData.shop.shopName).toBe('Best Shop');
      expect(res.sellerData).not.toHaveProperty('userEmail');
      expect((await http.get('/products/filter-by-shop/nothing')).statusCode).toBe(404);
    });

    it('shows one product and the related products', async () => {
      const shown = await makeProduct(ds, { catSlug: phones.catSlug });
      await makeProduct(ds, { catSlug: phones.catSlug, status: 'inactive' });
      expect((await http.get(`/products/${shown.slug}`)).json().slug).toBe(shown.slug);
      const related = (await http.get(`/products/admin/related/${phones.catSlug}`)).json();
      expect(slugsOf(related)).toEqual([shown.slug]);
    });

    it('shows a hidden product only to admins and its seller', async () => {
      const hidden = await makeProduct(ds, { sellerSlug: seller.slug, approvalStatus: 'pending' });
      const url = `/products/${hidden.slug}`;
      for (const visitor of [null, buyer, otherSeller]) {
        expect((await http.get(url, visitor)).statusCode).toBe(404);
      }
      for (const manager of [seller, admin]) {
        expect((await http.get(url, manager)).json().slug).toBe(hidden.slug);
      }
    });

    it('splits the admin and seller product tables', async () => {
      const house = await makeProduct(ds, { productName: 'A', stock: 0 });
      const pending = await makeProduct(ds, {
        productName: 'B',
        sellerSlug: seller.slug,
        addedBy: 'seller',
        approvalStatus: 'pending',
      });
      const sort = 'sortBy=productName&sortType=asc';

      const slugsAt = async (url: string, user: User) => slugsOf((await http.get(url, user)).json().items);

      expect(await slugsAt(`/products/admin?${sort}`, admin)).toEqual([house.slug, pending.slug]);
      expect(await slugsAt(`/products/admin?${sort}&view=outOfStock`, admin)).toEqual([house.slug]);
      expect(await slugsAt(`/products/admin?${sort}&view=fromSellers`, admin)).toEqual([pending.slug]);
      expect(await slugsAt(`/products/admin?${sort}&view=pending`, admin)).toEqual([pending.slug]);

      const own = `/products/seller/${seller.slug}?${sort}`;
      expect(await slugsAt(own, seller)).toEqual([pending.slug]);
      expect(await slugsAt(`${own}&view=pending`, seller)).toEqual([pending.slug]);
      expect(await slugsAt(`${own}&view=outOfStock`, seller)).toEqual([]);

      expect((await http.get(`/products/admin?${sort}`, seller)).statusCode).toBe(403);
      expect((await http.get(`/products/seller/${seller.slug}`, otherSeller)).statusCode).toBe(403);
    });
  });
});
