import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import { Address } from '../src/modules/addresses/entities/address.entity';
import { CouponsService } from '../src/modules/coupons/coupons.service';
import type { Coupon } from '../src/modules/coupons/entities/coupon.entity';
import { Product } from '../src/modules/products/entities/product.entity';
import type { User } from '../src/modules/users/entities/user.entity';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';
import { makeCoupon, makeProduct, makeUser } from './support/factories';
import { httpClient } from './support/http';

describe('cart, wishlist, addresses and coupons', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  let http: ReturnType<typeof httpClient>;
  let admin: User, alice: User, bob: User;
  let product: Product;

  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
    http = httpClient(app);
  });
  beforeEach(async () => {
    await resetDb(app);
    admin = await makeUser(ds, { role: 'admin' });
    alice = await makeUser(ds);
    bob = await makeUser(ds);
    product = await makeProduct(ds);
  });
  afterAll(() => app?.close());

  describe('cart', () => {
    const addToCart = (quantity: number, user = alice) =>
      http.post('/cart', { user_slug: user.slug, product_slug: product.slug, quantity }, user);
    const cartOf = async (user: User) => (await http.get(`/cart?user_slug=${user.slug}`, user)).json();

    it('returns cart rows as products with quantity and cart_slug', async () => {
      const added = (await addToCart(2)).json();
      expect(added).toMatchObject({ slug: expect.any(String), quantity: 2 });
      expect(await cartOf(alice)).toMatchObject([
        { slug: product.slug, productName: product.productName, quantity: 2, cart_slug: added.slug },
      ]);
    });

    it('merges a product added twice, even at the same moment', async () => {
      await addToCart(1);
      expect((await addToCart(2)).json().quantity).toBe(3);
      await Promise.all([addToCart(1, bob), addToCart(1, bob)]);
      expect(await cartOf(alice)).toMatchObject([{ quantity: 3 }]);
      expect(await cartOf(bob)).toMatchObject([{ quantity: 2 }]);
    });

    it('changes and removes rows', async () => {
      const { slug } = (await addToCart(1)).json();
      expect((await http.patch(`/cart?cart_slug=${slug}`, { quantity: 4 }, alice)).json().quantity).toBe(4);
      const row = `/cart?user_slug=${alice.slug}&product_slug=${product.slug}`;
      expect((await http.del(row, alice)).statusCode).toBe(200);
      expect(await cartOf(alice)).toEqual([]);
      await addToCart(1);
      expect((await http.del(`/cart/delete_all/${alice.slug}`, alice)).json()).toEqual({ deletedCount: 1 });
    });

    it("blocks access to another user's cart", async () => {
      const { slug } = (await addToCart(1, bob)).json();
      const bobs = `user_slug=${bob.slug}`;
      expect((await http.get(`/cart?${bobs}`, alice)).statusCode).toBe(403);
      expect((await http.patch(`/cart?cart_slug=${slug}`, { quantity: 9 }, alice)).statusCode).toBe(403);
      expect((await http.del(`/cart?${bobs}&product_slug=${product.slug}`, alice)).statusCode).toBe(403);
      expect((await http.del(`/cart/delete_all/${bob.slug}`, alice)).statusCode).toBe(403);
      expect((await http.get(`/cart?${bobs}`)).statusCode).toBe(401);
      expect((await http.get('/cart', alice)).statusCode).toBe(403);
      expect(await cartOf(bob)).toMatchObject([{ quantity: 1 }]);
    });

    it('adds to the cart of the signed-in user, whatever the body says', async () => {
      await http.post('/cart', { user_slug: bob.slug, product_slug: product.slug, quantity: 1 }, alice);
      expect(await cartOf(bob)).toEqual([]);
      expect(await cartOf(alice)).toHaveLength(1);
    });

    it('leaves out products that are no longer sold', async () => {
      await addToCart(1);
      await ds.getRepository(Product).update({ slug: product.slug }, { status: 'inactive' });
      expect(await cartOf(alice)).toEqual([]);
      expect((await addToCart(1)).statusCode).toBe(404);
    });

    it.each([0, -1, 1.5])('rejects a quantity of %d', async (quantity) => {
      expect((await addToCart(quantity)).statusCode).toBe(400);
    });
  });

  describe('wishlist', () => {
    const addToWishlist = (user = alice) =>
      http.post('/wishlist', { ...product, user_slug: user.slug }, user);
    const wishlistOf = async (user: User) =>
      (await http.get(`/wishlist?user_slug=${user.slug}`, user)).json();

    it('returns the existing row for a product added twice', async () => {
      const first = (await addToWishlist()).json();
      expect(first).toMatchObject({
        message: 'success-wishlist',
        data: { slug: product.slug, user_slug: alice.slug, wishlist_slug: expect.any(String) },
      });
      expect((await addToWishlist()).json()).toEqual(first);
      expect(await wishlistOf(alice)).toHaveLength(1);
    });

    it('shows current product details', async () => {
      await addToWishlist();
      await ds.getRepository(Product).update({ slug: product.slug }, { price: 77 });
      expect(await wishlistOf(alice)).toMatchObject([
        { slug: product.slug, price: 77, user_slug: alice.slug },
      ]);
    });

    it('removes one row or all of them', async () => {
      const row = `/wishlist?user_slug=${alice.slug}&product_slug=${product.slug}`;
      await addToWishlist();
      expect((await http.del(row, alice)).statusCode).toBe(200);
      expect(await wishlistOf(alice)).toEqual([]);
      await addToWishlist();
      expect((await http.del(`/wishlist/delete_all/${alice.slug}`, alice)).json()).toEqual({
        deletedCount: 1,
      });
    });

    it("blocks access to another user's wishlist", async () => {
      await addToWishlist(bob);
      const bobs = `/wishlist?user_slug=${bob.slug}`;
      expect((await http.get(bobs, alice)).statusCode).toBe(403);
      expect((await http.del(`${bobs}&product_slug=${product.slug}`, alice)).statusCode).toBe(403);
      expect((await http.del(`/wishlist/delete_all/${bob.slug}`, alice)).statusCode).toBe(403);
    });
  });

  describe('addresses', () => {
    const address = {
      name: 'Home',
      email: 'someone.else@example.com',
      phone: '123',
      country: 'Bangladesh',
      division: 'Dhaka',
      district: 'Dhaka',
      thana: 'Banani',
      address: 'Road 11',
    };
    const save = async (user: User) => {
      const res = await http.post('/addresses', { ...address, user_slug: alice.slug }, user);
      expect(res.json()).toEqual({ message: 'Success' });
      return ds.getRepository(Address).findOneByOrFail({ user_slug: user.slug });
    };

    it("lists a user's addresses, whatever contact email they contain", async () => {
      const { slug } = await save(alice);
      await save(bob);
      expect((await http.get(`/addresses/${alice.email}`, alice)).json()).toMatchObject([
        { ...address, slug },
      ]);
      expect((await http.get(`/addresses/${bob.email}`, alice)).statusCode).toBe(403);
    });

    it('lets only the owner change or delete an address', async () => {
      const url = `/addresses/${(await save(bob)).slug}`;
      const change = { ...address, name: 'Office', user_slug: alice.slug };
      expect((await http.put(url, change, alice)).statusCode).toBe(403);
      expect((await http.del(url, alice)).statusCode).toBe(403);
      expect((await http.put(url, change, bob)).json()).toMatchObject({
        name: 'Office',
        user_slug: bob.slug,
      });
      expect((await http.del(url, bob)).statusCode).toBe(200);
      expect((await http.put(url, change, bob)).statusCode).toBe(404);
    });
  });

  describe('coupons', () => {
    // The admin form sends every number as text.
    const form = {
      name: 'Eid sale',
      code: 'EID',
      items_number: '5',
      expired_date: '2099-12-31',
      minimum_purchase: '100.50',
      discount: { value: '10', role: 'percent' },
      status: 'active',
    };

    it('lets admins manage coupons from the admin form', async () => {
      expect((await http.post('/coupon', form, admin)).json()).toEqual({ message: 'Success' });
      const [created] = (await http.get('/coupon/admin?search=eid', admin)).json();
      expect(created).toMatchObject({
        items_number: 5,
        minimum_purchase: 100.5,
        discount: { value: 10, role: 'percent' },
        apply_qty: 0,
      });
      const url = `/coupon/${created.slug}`;
      expect((await http.patch(url, { ...form, status: 'inactive' }, admin)).json().status).toBe('inactive');
      expect((await http.get(url, admin)).json().slug).toBe(created.slug);
      expect((await http.post('/coupon', form, admin)).statusCode).toBe(409);
      expect((await http.del(url, admin)).statusCode).toBe(200);
    });

    it('lets customers look up a code but not see or change the rest', async () => {
      const coupon = await makeCoupon(ds);
      const lookup = `/coupon/apply/couponCode?code=${coupon.code}`;
      expect((await http.get(lookup, alice)).json()).toMatchObject({ code: coupon.code });
      expect((await http.get(lookup)).statusCode).toBe(401);
      expect((await http.get('/coupon/admin', alice)).statusCode).toBe(403);
      expect((await http.get(`/coupon/${coupon.slug}`, alice)).statusCode).toBe(403);
      expect((await http.post('/coupon', form, alice)).statusCode).toBe(403);
    });

    it.each([
      { discount: { role: 'free', value: 1 } },
      { discount: { role: 'percent', value: 101 } },
      { discount: undefined },
      { items_number: '1.5' },
      { expired_date: 'soon' },
    ])('rejects %j', async (change) => {
      expect((await http.post('/coupon', { ...form, ...change }, admin)).statusCode).toBe(400);
    });

    describe('at checkout', () => {
      const today = () => new Date().toISOString().slice(0, 10);
      const findUsable = (code: string) =>
        ds.transaction((manager) => app.get(CouponsService).findUsable(code, 10_000, manager));

      it.each<[string, Partial<Coupon>]>([
        ['inactive', { status: 'inactive' }],
        ['expired', { expired_date: '2020-01-01' }],
        ['used up', { items_number: 2, apply_qty: 2 }],
        ['meant for larger orders', { minimum_purchase: 100.01 }],
      ])('refuses a coupon that is %s', async (_reason, values) => {
        const { code } = await makeCoupon(ds, values);
        await expect(findUsable(code)).rejects.toMatchObject({ status: 409 });
      });

      it('refuses an unknown code', async () => {
        await expect(findUsable('NOTHING')).rejects.toMatchObject({ status: 409 });
      });

      it('accepts a coupon on its last day, at exactly its minimum', async () => {
        const { code } = await makeCoupon(ds, { expired_date: today(), minimum_purchase: 100 });
        expect(await findUsable(code)).toMatchObject({ code });
      });
    });
  });
});
