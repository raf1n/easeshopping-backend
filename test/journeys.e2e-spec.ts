import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import { seedAdmin } from '../src/database/seeds/seed-admin';
import { MailService } from '../src/modules/mail/mail.service';
import { SslCommerzGateway } from '../src/modules/sales/payments/sslcommerz.gateway';
import { createTestApp } from './support/app';
import { checkoutBody, SHIPPING } from './support/checkout';
import { resetDb } from './support/db';
import type { FakeMailService, FakeSslCommerzGateway } from './support/fakes';
import { PASSWORD } from './support/passwords';
import { validEnv } from './support/valid-env';

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

const CUSTOMER_LOGIN = '/auth/login';
const STAFF_LOGIN = '/auth/staff/login';

/** Each test walks through the shop as the frontends do, using only HTTP requests. */
describe('journeys', () => {
  let app: NestNodeApplication;
  let mail: FakeMailService;
  let gateway: FakeSslCommerzGateway;
  let admin: Session;

  type Session = Awaited<ReturnType<typeof signIn>>;

  const call = async (method: Method, url: string, body?: object, token?: string) => {
    const headers = token ? { authorization: `Bearer ${token}` } : {};
    const response = await app.inject({ method, url, payload: body, headers });
    if (response.statusCode >= 400) throw new Error(`${method} ${url}: ${response.body}`);
    return response.json();
  };

  const signIn = async (email: string, url = CUSTOMER_LOGIN) => {
    const { slug, accessToken } = await call('POST', url, { email, password: PASSWORD });
    return {
      slug: slug as string,
      get: (path: string) => call('GET', path, undefined, accessToken),
      post: (path: string, body: object) => call('POST', path, body, accessToken),
      patch: (path: string, body: object) => call('PATCH', path, body, accessToken),
      del: (path: string) => call('DELETE', path, undefined, accessToken),
    };
  };

  const signUp = async (email: string) => {
    await call('POST', '/auth/register', { fullName: 'Customer', email, password: PASSWORD });
    await call('POST', '/auth/verify-email', { token: await mail.tokenFor(email, 'verify-email') });
    return signIn(email);
  };

  const addProduct = async (session: Session, changes: object = {}) => {
    await admin.post('/categories', {
      catName: 'Phones',
      catImage: 'https://example.com/a.png',
      catStatus: 'active',
    });
    const [{ catSlug }] = await call('GET', '/categories');
    const product = {
      productName: 'Phone',
      catSlug,
      price: 1000,
      stock: 5,
      description: 'A phone',
      imageURL: ['https://example.com/a.png'],
      status: 'active',
      ...changes,
    };
    await session.post('/products', product);
    return (await admin.get('/products/admin?search=')).items[0];
  };

  const becomeSeller = async () => {
    const applicant = await signUp('owner@example.com');
    const application = {
      email: 'shop@example.com',
      fullName: 'Owner',
      phone: '123',
      shop: { shopName: 'Best Shop' },
    };
    const { slug } = await applicant.post('/seller-applications', application);
    await admin.patch(`/seller-applications/${slug}`, { status: 'approved' });
    const token = await mail.tokenFor('shop@example.com', 'reset-password');
    await call('POST', '/auth/reset-password', { token, password: PASSWORD });
    return signIn('shop@example.com', STAFF_LOGIN);
  };

  beforeAll(async () => {
    app = await createTestApp();
    mail = app.get(MailService);
    gateway = app.get(SslCommerzGateway);
  });
  beforeEach(async () => {
    await resetDb(app);
    mail.outbox.length = 0;
    await seedAdmin(app.get(DataSource), 'admin@example.com', PASSWORD);
    admin = await signIn('admin@example.com', STAFF_LOGIN);
  });
  afterAll(() => app?.close());

  it('customer: browse, use a coupon, pay online and see the paid order', async () => {
    await addProduct(admin);
    await admin.post('/coupon', {
      name: 'Welcome',
      code: 'WELCOME',
      discount: { role: 'percent', value: 10 },
      itemsNumber: 10,
      expiredDate: '2099-12-31',
      status: 'active',
    });

    const [product] = (await call('GET', '/products/filter?search=phone')).items;
    const customer = await signUp('customer@example.com');
    await customer.post('/cart', { productSlug: product.slug, quantity: 2 });
    const site = await customer.get(`/with-user/${customer.slug}`);
    expect(site.cart).toMatchObject([{ slug: product.slug, quantity: 2 }]);

    gateway.createSession.mockResolvedValue({ url: 'https://pay.example.com/1' });
    const total = 2000 - 200 + SHIPPING;
    const placed = await customer.post(
      '/orders',
      checkoutBody([[product, 2]], { paymentMethod: 'ssl', couponCode: 'WELCOME', total }),
    );
    expect(placed.paymentUrl).toBe('https://pay.example.com/1');

    const [{ transactionId }] = (await customer.get(`/orders?userSlug=${customer.slug}`)).items;
    gateway.validate.mockResolvedValue({ status: 'VALID', transactionId, amount: total, currency: 'BDT' });
    const redirect = await app.inject({
      method: 'POST',
      url: `/orders/payment/success/${transactionId}`,
      payload: 'val_id=v1',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
    });
    expect(redirect.headers.location).toBe(`${validEnv.FRONTEND_URL}/payment_success`);

    const [order] = (await customer.get(`/orders?userSlug=${customer.slug}`)).items;
    expect(order).toMatchObject({ paymentStatus: 'success', total, discount: 200 });
    expect((await customer.get(`/with-user/${customer.slug}`)).cart).toEqual([]);
    expect(await call('GET', `/products/${product.slug}`)).toMatchObject({ stock: 3 });
  });

  it('seller: apply, get approved, sell a product and request a withdrawal', async () => {
    const seller = await becomeSeller();
    const product = await addProduct(seller);
    expect(product).toMatchObject({ approvalStatus: 'pending', sellerSlug: seller.slug });
    await admin.patch(`/products/${product.slug}`, { approvalStatus: 'approved' });

    const customer = await signUp('customer@example.com');
    await customer.post('/orders', checkoutBody([[product, 2]]));
    const [order] = (await seller.get(`/orders/seller_slug/${seller.slug}?search=`)).items;
    expect(order).toMatchObject({ total: 2000, productList: [{ slug: product.slug, quantity: 2 }] });

    const bank = await admin.post('/withdraw-methods', { name: 'Bank', min: 1000, max: 5000, charge: 10 });
    await admin.patch(`/orders/${order.slug}`, { orderStatus: 'completed' });
    const request = { methodSlug: bank.slug, amount: 1500, information: 'Account 1' };
    const { slug: withdrawSlug } = await seller.post('/withdraws', request);
    await admin.patch(`/withdraws/${withdrawSlug}`, { status: 'paid' });
    expect((await seller.get('/withdraws')).items).toMatchObject([{ amount: 1500, status: 'paid' }]);
    expect(await seller.get('/withdraws/balance')).toMatchObject({ earned: 2000, available: 500 });
  });

  it('admin: approve a product, decline an order and remove a reported review', async () => {
    const seller = await becomeSeller();
    const { slug } = await addProduct(seller);
    expect((await call('GET', '/products/filter')).items).toEqual([]);
    await admin.patch(`/products/${slug}`, { approvalStatus: 'approved' });
    const [product] = (await call('GET', '/products/filter')).items;
    const stock = async () => (await call('GET', `/products/${slug}`)).stock;

    const customer = await signUp('customer@example.com');
    const declined = (await customer.post('/orders', checkoutBody([[product, 2]]))).order;
    expect(await stock()).toBe(3);
    await admin.patch(`/orders/${declined.slug}`, { orderStatus: 'declined' });
    expect(await stock()).toBe(5);

    const delivered = (await customer.post('/orders', checkoutBody([[product, 1]]))).order;
    await admin.patch(`/orders/${delivered.slug}`, { orderStatus: 'delivered' });
    const review = { productSlug: slug, orderSlug: delivered.slug, message: 'Rude words', rating: 1 };
    await customer.post('/reviews', review);
    await seller.post('/reporteditems', { productSlug: slug, title: 'Bad review', note: 'Please remove' });

    const [report] = (await admin.get('/reporteditems/findAllForAdmin?search=')).items;
    const [reported] = (await admin.get('/reviews/findAllForAdmin?search=')).items;
    await admin.del(`/reviews/${reported.slug}`);
    await admin.del(`/reporteditems/${report.slug}`);
    expect(await call('GET', `/reviews/reviewProducts/${slug}`)).toMatchObject({ total: 0 });
    expect(await call('GET', `/products/${slug}`)).toMatchObject({ rating: 0, stock: 4 });
  });
});
