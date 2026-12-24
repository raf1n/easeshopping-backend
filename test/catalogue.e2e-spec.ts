import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import { Category } from '../src/modules/categories/entities/category.entity';
import { Product } from '../src/modules/products/entities/product.entity';
import { User } from '../src/modules/users/entities/user.entity';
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
      user_email: 'owner@example.com',
      shop: { shop_name: 'Best Shop' },
    });
    otherSeller = await makeUser(ds, { role: 'seller' });
    buyer = await makeUser(ds);
    phones = await makeCategory(ds, { cat_slug: 'phones_1', cat_name: 'Phones' });
    productBody = {
      productName: 'Blue Phone',
      catSlug: phones.cat_slug,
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
      const body = { cat_name: 'Laptops', cat_image: 'https://example.com/a.png', cat_status: 'active' };
      expect((await http.post('/categories', body, admin)).json()).toEqual({ message: 'Success' });
      const [created] = (await http.get('/categories/admin?search=lap', admin)).json();
      expect(created).toMatchObject(body);

      const url = `/categories/${created.cat_slug}`;
      expect((await http.patch(url, { cat_status: 'inactive' }, admin)).json().cat_status).toBe('inactive');
      expect((await http.get('/categories')).json()).toHaveLength(1);
      expect((await http.del(url, admin)).statusCode).toBe(200);
      expect((await http.del(url, admin)).statusCode).toBe(404);
    });

    it('keeps a category that still has products', async () => {
      await makeProduct(ds, { catSlug: phones.cat_slug });
      expect((await http.del(`/categories/${phones.cat_slug}`, admin)).statusCode).toBe(409);
    });

    it('lists subcategories with the name of their category', async () => {
      const laptops = await makeCategory(ds, { cat_name: 'Laptops' });
      const body = { cat_slug: phones.cat_slug, subcat_name: 'Android', subcat_status: 'active' };
      expect((await http.post('/sub-categories', body, admin)).json()).toEqual({ message: 'Success' });
      await makeSubCategory(ds, { cat_slug: laptops.cat_slug, subcat_name: 'Gaming' });

      const listed = (await http.get('/sub-categories/admin?sortBy=cat_name&sortType=asc', admin)).json();
      expect(listed).toMatchObject([
        { subcat_name: 'Gaming', cat_name: 'Laptops' },
        { subcat_name: 'Android', cat_name: 'Phones', cat_slug: phones.cat_slug },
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
      ['/categories', { cat_name: 'x' }],
      ['/sub-categories', { cat_slug: 'phones_1', subcat_name: 'x' }],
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
        message: 'success',
        data: {
          subCatSlug: null,
          brandSlug: null,
          price: 199.99,
          approvalStatus: 'approved',
          addedBy: 'admin',
        },
      });
    });

    it('forces ownership and approval on seller products', async () => {
      const claims = {
        seller_slug: otherSeller.slug,
        addedBy: 'admin',
        approvalStatus: 'approved',
        rating: 5,
        isFeatured: true,
      };
      const res = await http.post('/products', { ...productBody, ...claims }, seller);
      expect(res.json().data).toMatchObject({
        seller_slug: seller.slug,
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

    it('lets sellers change only their own products, and not the protected fields', async () => {
      const own = await makeProduct(ds, { seller_slug: seller.slug, approvalStatus: 'pending' });
      const other = await makeProduct(ds, { seller_slug: otherSeller.slug });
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

  describe('browsing products', () => {
    it('groups the products shown in the shop', async () => {
      const featured = await makeProduct(ds, { isFeatured: true });
      const popular = await makeProduct(ds, { isPopular: true });
      await makeProduct(ds, { isFeatured: true, status: 'inactive' });
      await makeProduct(ds, { isFeatured: true, approvalStatus: 'pending' });

      const lists = (await http.get('/products')).json();
      expect(slugsOf(lists.featuredProducts)).toEqual([featured.slug]);
      expect(slugsOf(lists.popularProducts)).toEqual([popular.slug]);
      expect(slugsOf(lists.allProductData)).toEqual([featured.slug, popular.slug]);
      expect(lists).toMatchObject({ topProducts: [], bestProducts: [], newProducts: [] });
    });

    it('filters with the storefront query format', async () => {
      const laptops = await makeCategory(ds, { cat_slug: 'laptops_1' });
      const cheap = await makeProduct(ds, { catSlug: phones.cat_slug, isFeatured: true, price: 400 });
      const onOffer = await makeProduct(ds, {
        catSlug: laptops.cat_slug,
        isFeatured: true,
        price: 900,
        offerPrice: 450,
      });
      await makeProduct(ds, { isFeatured: true });
      await makeProduct(ds, { catSlug: phones.cat_slug });
      await makeProduct(ds, { catSlug: phones.cat_slug, isFeatured: true, price: 900 });

      const url =
        '/products/filter?search=&categories=%20PHONES%20laptops&sub_category=&brands=&highlight=isFeatured&min=0&max=500';
      const res = (await http.get(url)).json();
      expect(res.count).toBe(2);
      expect(slugsOf(res.filteredProducts).sort()).toEqual([cheap.slug, onOffer.slug].sort());
    });

    it('filters by name, brand and subcategory', async () => {
      const brand = await makeBrand(ds, { slug: 'acme_1' });
      const sub = await makeSubCategory(ds, { cat_slug: phones.cat_slug });
      const match = await makeProduct(ds, {
        productName: '100% Cotton',
        catSlug: phones.cat_slug,
        brandSlug: brand.slug,
        subCatSlug: sub.slug,
      });
      await makeProduct(ds, { productName: '100 Cotton', brandSlug: brand.slug });
      const url = `/products/filter?search=100%25&categories=&sub_category=${sub.slug}&brands=%20acme&highlight=&min=0&max=15000`;
      expect(slugsOf((await http.get(url)).json().filteredProducts)).toEqual([match.slug]);
    });

    it('rejects an unknown highlight', async () => {
      expect((await http.get('/products/filter?highlight=price&min=0&max=9')).statusCode).toBe(400);
    });

    it('filters the products of one shop without exposing private seller data', async () => {
      const own = await makeProduct(ds, { seller_slug: seller.slug });
      await makeProduct(ds, { seller_slug: otherSeller.slug });
      const res = (await http.get('/products/filter-by-shop/Best%20Shop?search=&min=0&max=15000')).json();
      expect(res).toMatchObject({ count: 1, filteredProducts: [{ slug: own.slug }] });
      expect(res.sellerData.shop.shop_name).toBe('Best Shop');
      expect(res.sellerData).not.toHaveProperty('user_email');
      const missing = await http.get('/products/filter-by-shop/Nothing');
      expect(missing.json()).toEqual({ sellerData: null, filteredProducts: [], count: 0 });
    });

    it('shows one product and the related products', async () => {
      const shown = await makeProduct(ds, { catSlug: phones.cat_slug });
      await makeProduct(ds, { catSlug: phones.cat_slug, status: 'inactive' });
      expect((await http.get(`/products/${shown.slug}`)).json().slug).toBe(shown.slug);
      const related = (await http.get(`/products/admin/related/${phones.cat_slug}`)).json();
      expect(slugsOf(related)).toEqual([shown.slug]);
    });

    it('splits the admin and seller product tables', async () => {
      const house = await makeProduct(ds, { productName: 'A', stock: 0 });
      const pending = await makeProduct(ds, {
        productName: 'B',
        seller_slug: seller.slug,
        addedBy: 'seller',
        approvalStatus: 'pending',
      });
      const sort = 'sortBy=productName&sortType=asc';

      const forAdmin = (await http.get(`/products/admin?${sort}`, admin)).json();
      expect(slugsOf(forAdmin.allProductData)).toEqual([house.slug, pending.slug]);
      expect(slugsOf(forAdmin.stockOutProducts)).toEqual([house.slug]);
      expect(slugsOf(forAdmin.sellerProducts)).toEqual([pending.slug]);
      expect(slugsOf(forAdmin.sellerPendingProducts)).toEqual([pending.slug]);

      const forSeller = (await http.get(`/products/seller/${seller.slug}?${sort}`, seller)).json();
      expect(slugsOf(forSeller.allProductData)).toEqual([pending.slug]);
      expect(slugsOf(forSeller.sellerPendingProducts)).toEqual([pending.slug]);
      expect(forSeller.stockOutProducts).toEqual([]);

      expect((await http.get(`/products/admin?${sort}`, seller)).statusCode).toBe(403);
      expect((await http.get(`/products/seller/${seller.slug}`, otherSeller)).statusCode).toBe(403);
    });
  });
});
