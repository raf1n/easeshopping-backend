import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource, type Repository } from 'typeorm';
import { Coupon } from '../src/modules/sales/coupons/entities/coupon.entity';
import { Inventory } from '../src/modules/catalog/inventories/entities/inventory.entity';
import { OrderItem } from '../src/modules/sales/orders/entities/order-item.entity';
import { Order } from '../src/modules/sales/orders/entities/order.entity';
import { OrderStatusService } from '../src/modules/sales/orders/order-status.service';
import { GatewayUnavailableError, SslCommerzGateway } from '../src/modules/sales/payments/sslcommerz.gateway';
import { Product } from '../src/modules/catalog/products/entities/product.entity';
import type { User } from '../src/modules/accounts/users/entities/user.entity';
import { createTestApp } from './support/app';
import { checkoutBody, type CheckoutLine } from './support/checkout';
import { resetDb } from './support/db';
import { makeCoupon, makeProduct, makeUser } from './support/factories';
import type { FakeSslCommerzGateway } from './support/fakes';
import { httpClient } from './support/http';

describe('checkout', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  let http: ReturnType<typeof httpClient>;
  let gateway: FakeSslCommerzGateway;
  let orders: Repository<Order>;
  let alice: User, bob: User;
  let product: Product, other: Product;

  const checkout = (user: User, lines: CheckoutLine[], changes: object = {}) =>
    http.post('/orders', checkoutBody(lines, changes), user);
  const stockOf = async ({ slug }: Product) =>
    (await ds.getRepository(Product).findOneByOrFail({ slug })).stock;
  const usesOf = async ({ slug }: Coupon) =>
    (await ds.getRepository(Coupon).findOneByOrFail({ slug })).applyQty;

  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
    orders = ds.getRepository(Order);
    gateway = app.get(SslCommerzGateway);
    http = httpClient(app);
  });
  beforeEach(async () => {
    await resetDb(app);
    gateway.createSession.mockReset().mockResolvedValue({ url: 'https://pay.example.com/1' });
    alice = await makeUser(ds, { fullName: 'Alice', phone: '123' });
    bob = await makeUser(ds);
    product = await makeProduct(ds, { price: 100, stock: 10 });
    other = await makeProduct(ds, { price: 19.99, offerPrice: 9.99, stock: 10 });
  });
  afterAll(() => app?.close());

  it('places a cash order and records the stock that left', async () => {
    const res = await checkout(alice, [
      [product, 2],
      [other, 1],
    ]);
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({
      paymentUrl: null,
      order: {
        orderStatus: 'pending',
        userSlug: alice.slug,
        subTotal: 209.99,
        shippingCost: 50,
        total: 259.99,
      },
    });
    expect(await stockOf(product)).toBe(8);
    expect(await ds.getRepository(Inventory).findOneBy({ productSlug: product.slug })).toMatchObject({
      quantity: 2,
      type: 'stockOut',
    });
    expect(await ds.getRepository(OrderItem).findOneBy({ productSlug: other.slug })).toMatchObject({
      unitPrice: 9.99,
      quantity: 1,
      snapshot: { productName: other.productName },
    });
  });

  it('needs a login', async () => {
    expect((await http.post('/orders', checkoutBody([[product, 1]]))).statusCode).toBe(401);
  });

  it('orders for the signed-in user, whatever the body says', async () => {
    const res = await checkout(alice, [[product, 1]], { userSlug: bob.slug });
    expect(res.json().order.userSlug).toBe(alice.slug);
  });

  it.each([{ total: 1 }, { subTotal: 1 }])('refuses changed prices: %j', async (change) => {
    expect((await checkout(alice, [[product, 1]], change)).statusCode).toBe(409);
    expect(await orders.count()).toBe(0);
    expect(await stockOf(product)).toBe(10);
  });

  it('saves nothing when one product is short', async () => {
    const res = await checkout(alice, [
      [product, 1],
      [other, 11],
    ]);
    expect(res.statusCode).toBe(409);
    expect(res.json().message).toBe(`${other.productName} does not have enough stock`);
    expect(await stockOf(product)).toBe(10);
    expect(await orders.count()).toBe(0);
  });

  it('adds up repeated rows of one product', async () => {
    const rows: CheckoutLine[] = [
      [product, 6],
      [product, 6],
    ];
    expect((await checkout(alice, rows)).statusCode).toBe(409);
    expect(await stockOf(product)).toBe(10);
  });

  it.each<Partial<Product>>([{ status: 'inactive' }, { approvalStatus: 'pending' }])(
    'refuses a product that is %j',
    async (values) => {
      await ds.getRepository(Product).update({ slug: product.slug }, values);
      expect((await checkout(alice, [[product, 1]])).statusCode).toBe(409);
    },
  );

  it.each([
    { productList: [] },
    { productList: [{ slug: 'x', quantity: 0.5 }] },
    { paymentMethod: 'card' },
    { paymentMethod: 'bKash' },
    { address: undefined },
  ])('rejects %j', async (change) => {
    expect((await checkout(alice, [[product, 1]], change)).statusCode).toBe(400);
  });

  describe('when orders arrive together', () => {
    it('lets only one customer buy the last item', async () => {
      const last = await makeProduct(ds, { stock: 1 });
      const results = await Promise.all([checkout(alice, [[last, 1]]), checkout(bob, [[last, 1]])]);
      expect(results.map((res) => res.statusCode).sort()).toEqual([201, 409]);
      expect(await stockOf(last)).toBe(0);
    });

    it('handles the same products in opposite order', async () => {
      const rounds = Array.from({ length: 4 }, () => [
        checkout(alice, [
          [product, 1],
          [other, 1],
        ]),
        checkout(bob, [
          [other, 1],
          [product, 1],
        ]),
      ]);
      const results = await Promise.all(rounds.flat());
      expect(results.map((res) => res.statusCode)).toEqual(Array(8).fill(201));
      expect(await stockOf(product)).toBe(2);
    });

    it('lets only one customer take the last use of a coupon', async () => {
      const coupon = await makeCoupon(ds, { itemsNumber: 1, discount: { role: 'amount', value: 10 } });
      const change = { couponCode: coupon.code, total: 140 };
      const results = await Promise.all([
        checkout(alice, [[product, 1]], change),
        checkout(bob, [[product, 1]], change),
      ]);
      expect(results.map((res) => res.statusCode).sort()).toEqual([201, 409]);
      expect(await usesOf(coupon)).toBe(1);
    });
  });

  it('applies a coupon', async () => {
    const coupon = await makeCoupon(ds, { discount: { role: 'percent', value: 25 } });
    const res = await checkout(alice, [[product, 2]], { couponCode: coupon.code, total: 200 });
    expect(res.json().order).toMatchObject({
      subTotal: 200,
      discount: 50,
      total: 200,
      couponSlug: coupon.slug,
    });
    expect(await usesOf(coupon)).toBe(1);
  });

  describe('bKash', () => {
    const bKash = (transactionId: string) => ({ paymentMethod: 'bKash', transactionId });

    it('keeps the transaction ID for an admin to check', async () => {
      const res = await checkout(alice, [[product, 1]], bKash('TRX1'));
      expect(res.json()).toMatchObject({
        paymentUrl: null,
        order: { transactionId: 'TRX1', paymentStatus: 'pending' },
      });
    });

    it('refuses a reused transaction ID', async () => {
      await checkout(alice, [[product, 1]], bKash('TRX1'));
      expect((await checkout(bob, [[product, 1]], bKash('TRX1'))).statusCode).toBe(409);
      expect(await stockOf(product)).toBe(9);
    });
  });

  describe('online payment', () => {
    it('returns the payment page', async () => {
      const res = await checkout(alice, [[product, 1]], { paymentMethod: 'ssl', userPhone: '999' });
      expect(res.json()).toMatchObject({
        paymentUrl: 'https://pay.example.com/1',
        order: { paymentMethod: 'ssl', paymentStatus: 'pending' },
      });
      expect(gateway.createSession).toHaveBeenCalledWith(
        expect.objectContaining({ total: 150, userSlug: alice.slug }),
        { name: 'Alice', email: alice.email, phone: '999' },
      );
    });

    it.each([
      ['refuses', () => Promise.resolve(null)],
      ['does not answer', () => Promise.reject(new GatewayUnavailableError())],
    ])('returns stock and the coupon when the gateway %s', async (_reason, reply) => {
      gateway.createSession.mockImplementation(reply);
      const coupon = await makeCoupon(ds, { discount: { role: 'amount', value: 10 } });
      const change = { paymentMethod: 'ssl', couponCode: coupon.code, total: 240 };
      const res = await checkout(alice, [[product, 2]], change);
      expect(res.statusCode).toBe(502);
      expect(await stockOf(product)).toBe(10);
      expect(await usesOf(coupon)).toBe(0);
      expect(await orders.findOneBy({ userSlug: alice.slug })).toMatchObject({ orderStatus: 'cancelled' });
    });
  });

  it('returns the stock of an order only once', async () => {
    const { slug } = (await checkout(alice, [[product, 3]])).json().order;
    const release = () =>
      ds.transaction((manager) => app.get(OrderStatusService).release(manager, slug, 'declined'));
    const results = await Promise.all([release(), release()]);
    expect(results.sort()).toEqual([false, true]);
    expect(await stockOf(product)).toBe(10);
  });
});
