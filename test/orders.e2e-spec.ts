import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import { Order } from '../src/modules/sales/orders/entities/order.entity';
import { Product } from '../src/modules/catalog/products/entities/product.entity';
import type { User } from '../src/modules/accounts/users/entities/user.entity';
import { createTestApp } from './support/app';
import { checkoutBody, type CheckoutLine } from './support/checkout';
import { resetDb } from './support/db';
import { makeProduct, makeUser } from './support/factories';
import { httpClient } from './support/http';

describe('orders', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  let http: ReturnType<typeof httpClient>;
  let admin: User, seller: User, otherSeller: User, alice: User, bob: User;
  let product: Product, otherProduct: Product;
  let order: Order;

  const placeOrder = async (user: User, lines: CheckoutLine[]): Promise<Order> =>
    (await http.post('/orders', checkoutBody(lines), user)).json().order;
  const change = (body: object, user = admin) => http.patch(`/orders/${order.slug}`, body, user);
  const stockOf = async ({ slug }: Product) =>
    (await ds.getRepository(Product).findOneByOrFail({ slug })).stock;

  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
    http = httpClient(app);
  });
  beforeEach(async () => {
    await resetDb(app);
    admin = await makeUser(ds, { role: 'admin' });
    seller = await makeUser(ds, { role: 'seller', shop: { shopName: 'Best Shop' } });
    otherSeller = await makeUser(ds, { role: 'seller' });
    alice = await makeUser(ds, { fullName: 'Alice', address: { city: 'Secret' } });
    bob = await makeUser(ds, { fullName: 'Bob' });
    product = await makeProduct(ds, { sellerSlug: seller.slug, price: 100, offerPrice: 80 });
    otherProduct = await makeProduct(ds, { sellerSlug: otherSeller.slug });
    order = await placeOrder(alice, [
      [product, 2],
      [otherProduct, 1],
    ]);
  });
  afterAll(() => app?.close());

  describe('for customers', () => {
    it('lists their own orders with the products', async () => {
      const url = `/orders?userSlug=${alice.slug}&orderStatus=`;
      const { items, total } = (await http.get(url, alice)).json();
      expect(total).toBe(1);
      expect(items[0]).toMatchObject({ slug: order.slug, total: 310 });
      expect(items[0].productList).toHaveLength(2);
      const filtered = (await http.get(`${url}completed`, alice)).json();
      expect(filtered).toEqual({ items: [], total: 0 });
      expect((await http.get(url, bob)).statusCode).toBe(403);
    });

    it('shows one order to its owner and to admins only', async () => {
      const url = `/orders/${order.slug}`;
      const shown = (await http.get(url, alice)).json();
      const row = shown.productList.find((item: Product) => item.slug === product.slug);
      expect(row).toMatchObject({
        productName: product.productName,
        price: 100,
        offerPrice: 80,
        quantity: 2,
      });
      expect((await http.get(url, admin)).statusCode).toBe(200);
      expect((await http.get(url, bob)).statusCode).toBe(403);
      expect((await http.get(url, seller)).statusCode).toBe(403);
      expect((await http.get('/orders/unknown', alice)).statusCode).toBe(404);
    });

    it('keeps order details after a product is deleted', async () => {
      expect((await http.del(`/products/${product.slug}`, admin)).statusCode).toBe(200);
      const { productList } = (await http.get(`/orders/${order.slug}`, alice)).json();
      expect(productList.map((item: Product) => item.productName)).toContain(product.productName);
    });
  });

  describe('for sellers', () => {
    it('shows only their own items, and the total of those', async () => {
      const [listed] = (await http.get(`/orders/seller_slug/${seller.slug}`, seller)).json().items;
      const query = `sellerSlug=${seller.slug}&orderSlug=${order.slug}`;
      const single = (await http.get(`/orders/seller_order?${query}`, seller)).json();
      for (const shown of [listed, single]) {
        expect(shown).toMatchObject({ slug: order.slug, total: 160, userData: { fullName: 'Alice' } });
        expect(shown.productList).toMatchObject([{ slug: product.slug, quantity: 2 }]);
        expect(shown.userData).not.toHaveProperty('address');
        // Together these tell what other sellers sold, and the transaction ID could cancel the order.
        for (const key of ['subTotal', 'discount', 'couponSlug', 'transactionId']) {
          expect(shown).not.toHaveProperty(key);
        }
      }
      expect(single.sellerData.shop.shopName).toBe('Best Shop');
    });

    it('can be filtered by status and payment method', async () => {
      const total = async (query: string) =>
        (await http.get(`/orders/seller_slug/${seller.slug}?${query}`, seller)).json().total;
      expect(await total('orderStatus=pending&paymentMethod=cod')).toBe(1);
      expect(await total('orderStatus=completed')).toBe(0);
      expect(await total('paymentMethod=ssl')).toBe(0);
    });

    it('hides other sellers and their orders', async () => {
      expect((await http.get(`/orders/seller_slug/${seller.slug}`, otherSeller)).statusCode).toBe(403);
      const theirs = `sellerSlug=${seller.slug}&orderSlug=${order.slug}`;
      expect((await http.get(`/orders/seller_order?${theirs}`, otherSeller)).statusCode).toBe(403);
      const foreign = await placeOrder(bob, [[otherProduct, 1]]);
      const mine = `sellerSlug=${seller.slug}&orderSlug=${foreign.slug}`;
      expect((await http.get(`/orders/seller_order?${mine}`, seller)).statusCode).toBe(404);
    });
  });

  describe('for admins', () => {
    it('pages, sorts and filters all orders', async () => {
      const second = await placeOrder(bob, [[product, 1]]);
      await http.patch(`/orders/${second.slug}`, { orderStatus: 'completed' }, admin);
      const url = '/orders/admin?sortBy=fullName&sortType=desc&search=&page=0&limit=1';
      const pageAt = async (address: string) => (await http.get(address, admin)).json();
      expect(await pageAt(url)).toMatchObject({
        items: [{ slug: second.slug, userData: { fullName: 'Bob' }, productList: [{ quantity: 1 }] }],
        total: 2,
      });
      expect(await pageAt(url.replace('page=0', 'page=1'))).toMatchObject({ items: [{ slug: order.slug }] });
      expect(await pageAt(`${url}&orderStatus=completed`)).toMatchObject({
        items: [{ slug: second.slug }],
        total: 1,
      });
      expect((await http.get(url, alice)).statusCode).toBe(403);
    });

    it('changes statuses and nothing else', async () => {
      const res = await change({ orderStatus: 'in_progress', paymentStatus: 'success', total: 1 });
      expect(res.json()).toMatchObject({ orderStatus: 'in_progress', paymentStatus: 'success', total: 310 });
      expect((await change({ orderStatus: 'lost' })).statusCode).toBe(400);
      expect((await change({ orderStatus: 'completed' }, alice)).statusCode).toBe(403);
      expect((await change({ orderStatus: 'completed' }, seller)).statusCode).toBe(403);
    });

    it('returns stock once when an order is declined twice', async () => {
      expect(await stockOf(product)).toBe(8);
      expect((await change({ orderStatus: 'declined' })).json().orderStatus).toBe('declined');
      expect((await change({ orderStatus: 'declined' })).statusCode).toBe(200);
      expect(await stockOf(product)).toBe(10);
    });

    it('does not reopen a declined order', async () => {
      await change({ orderStatus: 'declined' });
      expect((await change({ orderStatus: 'pending' })).statusCode).toBe(409);
      expect((await change({ orderStatus: 'cancelled' })).statusCode).toBe(409);
    });

    it('deletes only closed orders', async () => {
      const url = `/orders/${order.slug}`;
      expect((await http.del(url, admin)).statusCode).toBe(409);
      await change({ orderStatus: 'declined' });
      expect((await http.del(url, alice)).statusCode).toBe(403);
      expect((await http.del(url, admin)).statusCode).toBe(200);
      expect(await ds.getRepository(Order).count()).toBe(0);
    });
  });
});
