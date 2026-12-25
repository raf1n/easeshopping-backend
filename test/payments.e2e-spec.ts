import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource, type Repository } from 'typeorm';
import { CartItem } from '../src/modules/sales/cart/entities/cart-item.entity';
import { Order } from '../src/modules/sales/orders/entities/order.entity';
import { PaymentCallbackService } from '../src/modules/sales/orders/payment/payment-callback.service';
import { UnpaidOrdersService } from '../src/modules/sales/orders/payment/unpaid-orders.service';
import { Payment } from '../src/modules/sales/payments/entities/payment.entity';
import { GatewayUnavailableError, SslCommerzGateway } from '../src/modules/sales/payments/sslcommerz.gateway';
import { Product } from '../src/modules/catalog/products/entities/product.entity';
import type { User } from '../src/modules/accounts/users/entities/user.entity';
import { createTestApp } from './support/app';
import { checkoutBody } from './support/checkout';
import { resetDb } from './support/db';
import { makeProduct, makeUser } from './support/factories';
import type { FakeSslCommerzGateway } from './support/fakes';
import { httpClient } from './support/http';
import { validEnv } from './support/valid-env';

describe('payment callbacks', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  let http: ReturnType<typeof httpClient>;
  let gateway: FakeSslCommerzGateway;
  let payments: Repository<Payment>;
  let alice: User;
  let product: Product;
  let transactionId: string;

  const order = () => ds.getRepository(Order).findOneByOrFail({ transactionId });
  const stock = async () => (await ds.getRepository(Product).findOneByOrFail({ slug: product.slug })).stock;
  const callback = (outcome: 'success' | 'fail' | 'cancel', fields?: Record<string, string>) =>
    http.postForm(`/orders/payment/${outcome}/${transactionId}`, fields);
  const ipn = (fields: Record<string, string>) => http.postForm('/orders/payment/ipn', fields);
  const validPayment = () => ({ status: 'VALID', transactionId, amount: 250, currency: 'BDT' });
  const placeOrder = async (changes: object) => {
    await http.post('/orders', checkoutBody([[product, 2]], changes), alice);
    return ds.getRepository(Order).findOneByOrFail({ userSlug: alice.slug });
  };

  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
    payments = ds.getRepository(Payment);
    gateway = app.get(SslCommerzGateway);
    http = httpClient(app);
  });
  beforeEach(async () => {
    await resetDb(app);
    alice = await makeUser(ds);
    product = await makeProduct(ds, { price: 100, stock: 10 });
    await ds
      .getRepository(CartItem)
      .save({ slug: 'row', userSlug: alice.slug, productSlug: product.slug, quantity: 2 });
    gateway.createSession.mockReset().mockResolvedValue({ url: 'https://pay.example.com/1' });
    ({ transactionId } = await placeOrder({ paymentMethod: 'ssl' }));
    gateway.validate.mockReset().mockResolvedValue(validPayment());
    gateway.findPayment.mockReset().mockResolvedValue(null);
  });
  afterAll(() => app?.close());

  it('confirms a payment that the gateway confirms', async () => {
    const res = await callback('success', { val_id: 'v', amount: '1', status: 'VALID' });
    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe(`${validEnv.FRONTEND_URL}/payment_success`);
    expect(gateway.validate).toHaveBeenCalledWith('v');
    expect(await order()).toMatchObject({ paymentStatus: 'success', orderStatus: 'pending' });
    expect(await payments.findOneBy({ valId: 'v' })).toMatchObject({
      status: 'paid',
      amount: 250,
      transactionId,
    });
    expect(await ds.getRepository(CartItem).countBy({ userSlug: alice.slug })).toBe(0);
  });

  describe('while the gateway does not answer', () => {
    beforeEach(() => gateway.validate.mockRejectedValue(new GatewayUnavailableError()));

    it('asks the gateway to report the payment again', async () => {
      expect((await ipn({ tran_id: transactionId, val_id: 'v' })).statusCode).toBe(503);
    });

    it('does not send the customer back to pay twice', async () => {
      const res = await callback('success', { val_id: 'v' });
      expect(res.headers.location).toBe(`${validEnv.FRONTEND_URL}/payment_pending`);
      expect(await order()).toMatchObject({ orderStatus: 'pending', paymentStatus: 'pending' });
    });
  });

  it.each<[string, Record<string, string>, object | null]>([
    ['no validation ID', {}, {}],
    ['a payment the gateway does not know', { val_id: 'v' }, null],
    ['another transaction', { val_id: 'v' }, { transactionId: 'other' }],
    ['the wrong amount', { val_id: 'v' }, { amount: 1 }],
    ['the wrong currency', { val_id: 'v' }, { currency: 'USD' }],
    ['a failed payment', { val_id: 'v' }, { status: 'FAILED' }],
  ])('does not mark an order paid for %s', async (_reason, fields, answer) => {
    gateway.validate.mockResolvedValue(answer && { ...validPayment(), ...answer });
    const res = await callback('success', fields);
    expect(res.headers.location).toBe(`${validEnv.FRONTEND_URL}/checkout`);
    expect((await order()).paymentStatus).toBe('pending');
    expect(await payments.count()).toBe(0);
  });

  it('confirms once when the browser and the gateway report together', async () => {
    await Promise.all([callback('success', { val_id: 'v' }), ipn({ tran_id: transactionId, val_id: 'v' })]);
    expect((await order()).paymentStatus).toBe('success');
    expect(await payments.countBy({ transactionId })).toBe(1);
  });

  it('confirms through the gateway alone, when the browser never returns', async () => {
    expect((await ipn({ tran_id: transactionId, val_id: 'v' })).statusCode).toBe(200);
    expect((await order()).paymentStatus).toBe('success');
  });

  it.each(['fail', 'cancel'] as const)('closes the order and returns its stock on %s', async (outcome) => {
    const res = await callback(outcome);
    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe(`${validEnv.FRONTEND_URL}/checkout`);
    await callback(outcome);
    expect((await order()).orderStatus).toBe('cancelled');
    expect(await stock()).toBe(10);
  });

  it('ignores a fail callback after payment', async () => {
    await callback('success', { val_id: 'v' });
    await callback('fail');
    expect(await order()).toMatchObject({ paymentStatus: 'success', orderStatus: 'pending' });
    expect(await stock()).toBe(8);
  });

  it('records a valid payment for a cancelled order without reopening it', async () => {
    await callback('cancel');
    const res = await callback('success', { val_id: 'v' });
    expect(res.headers.location).toBe(`${validEnv.FRONTEND_URL}/checkout`);
    expect(await order()).toMatchObject({ orderStatus: 'cancelled', paymentStatus: 'pending' });
    expect(await payments.findOneBy({ valId: 'v' })).toMatchObject({ status: 'needs_review' });
  });

  it('records a second payment for the same order for review', async () => {
    await callback('success', { val_id: 'first' });
    await callback('success', { val_id: 'second' });
    expect(await payments.findOneBy({ valId: 'first' })).toMatchObject({ status: 'paid' });
    expect(await payments.findOneBy({ valId: 'second' })).toMatchObject({ status: 'needs_review' });
  });

  describe('that need a decision', () => {
    let admin: User;
    beforeEach(async () => {
      admin = await makeUser(ds, { role: 'admin' });
      await callback('success', { val_id: 'first' });
      await callback('success', { val_id: 'second' });
    });
    const waiting = async () => (await http.get('/payments?status=needs_review', admin)).json();
    const decide = (id: string, status: string, user = admin) =>
      http.patch(`/payments/${id}`, { status }, user);

    it('are listed for admins, who record what they did', async () => {
      const { items, total } = await waiting();
      expect(total).toBe(1);
      expect(items[0]).toMatchObject({ valId: 'second', amount: 250, transactionId });
      expect((await http.get('/payments', admin)).json().total).toBe(2);
      expect((await http.get('/payments', alice)).statusCode).toBe(403);

      expect((await decide(items[0].id, 'refunded', alice)).statusCode).toBe(403);
      expect((await decide(items[0].id, 'paid')).statusCode).toBe(400);
      expect((await decide(items[0].id, 'refunded')).json()).toMatchObject({ status: 'refunded' });
      expect((await decide(items[0].id, 'resolved')).statusCode).toBe(409);
      expect((await waiting()).total).toBe(0);
    });

    it('cannot be chosen among the normal payments', async () => {
      const { id } = await payments.findOneByOrFail({ valId: 'first' });
      expect((await decide(id, 'refunded')).statusCode).toBe(409);
      expect((await decide('not-an-id', 'refunded')).statusCode).toBe(400);
    });

    it('keep their order from being deleted', async () => {
      const { slug } = await order();
      await http.patch(`/orders/${slug}`, { orderStatus: 'declined' }, admin);
      expect((await http.del(`/orders/${slug}`, admin)).statusCode).toBe(409);
    });
  });

  describe('unpaid orders', () => {
    const closeUnpaid = () => app.get(UnpaidOrdersService).closeAbandoned();
    const placeAnHourAgo = () => ds.query(`UPDATE orders SET created_at = now() - interval '61 minutes'`);

    it('returns the stock when the customer never comes back to pay', async () => {
      await closeUnpaid();
      expect(await stock()).toBe(8);
      await placeAnHourAgo();
      await closeUnpaid();
      expect(await stock()).toBe(10);
      expect(await order()).toMatchObject({ orderStatus: 'cancelled' });
    });

    it('are closed when the scheduler asks, and nobody else', async () => {
      await placeAnHourAgo();
      const ask = (secret: string) =>
        app.inject({ url: '/cron/unpaid-orders', headers: { authorization: `Bearer ${secret}` } });
      expect((await ask('wrong')).statusCode).toBe(401);
      expect(await stock()).toBe(8);
      expect((await ask(validEnv.CRON_SECRET)).statusCode).toBe(200);
      expect(await stock()).toBe(10);
    });

    it('confirms a payment that nobody reported, instead of closing the order', async () => {
      gateway.findPayment.mockResolvedValue('v');
      await placeAnHourAgo();
      await closeUnpaid();
      expect(gateway.findPayment).toHaveBeenCalledWith(transactionId);
      expect(await order()).toMatchObject({ orderStatus: 'pending', paymentStatus: 'success' });
      expect(await stock()).toBe(8);
    });

    it('waits when the gateway cannot say whether an order was paid', async () => {
      gateway.findPayment.mockRejectedValue(new GatewayUnavailableError());
      await placeAnHourAgo();
      await closeUnpaid();
      expect(await order()).toMatchObject({ orderStatus: 'pending' });
    });

    it('keeps the money and the stock right when a payment arrives while the order is closed', async () => {
      await placeAnHourAgo();
      await Promise.all([closeUnpaid(), callback('success', { val_id: 'v' })]);
      const isPaid = (await order()).paymentStatus === 'success';
      expect(await stock()).toBe(isPaid ? 8 : 10);
      expect(await payments.findOneBy({ valId: 'v' })).toMatchObject({
        status: isPaid ? 'paid' : 'needs_review',
      });
    });

    it('goes on with the other orders when one cannot be closed', async () => {
      await http.post('/orders', { ...checkoutBody([[product, 1]]), paymentMethod: 'ssl' }, alice);
      await placeAnHourAgo();
      const settle = jest.spyOn(app.get(PaymentCallbackService), 'settle');
      settle.mockRejectedValueOnce(new Error('database is busy'));
      await closeUnpaid();
      settle.mockRestore();
      expect(await ds.getRepository(Order).countBy({ orderStatus: 'cancelled' })).toBe(1);
    });

    it('leaves paid and cash orders alone', async () => {
      await callback('success', { val_id: 'v' });
      await http.post('/orders', checkoutBody([[product, 1]]), alice);
      await placeAnHourAgo();
      await closeUnpaid();
      expect(await ds.getRepository(Order).countBy({ orderStatus: 'pending' })).toBe(2);
    });
  });

  it('cannot cancel an order that is not paid online', async () => {
    await resetDb(app);
    alice = await makeUser(ds);
    product = await makeProduct(ds, { price: 100, stock: 10 });
    ({ transactionId } = await placeOrder({ paymentMethod: 'cod' }));
    expect((await callback('cancel')).statusCode).toBe(302);
    expect((await order()).orderStatus).toBe('pending');
  });

  it('answers calmly for an unknown transaction', async () => {
    expect((await http.postForm('/orders/payment/cancel/unknown')).statusCode).toBe(302);
    expect((await http.postForm('/orders/payment/success/unknown', { val_id: 'v' })).statusCode).toBe(302);
  });
});
