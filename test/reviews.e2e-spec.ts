import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource } from 'typeorm';
import { Order, type OrderStatus } from '../src/modules/sales/orders/entities/order.entity';
import { Product } from '../src/modules/catalog/products/entities/product.entity';
import { User } from '../src/modules/accounts/users/entities/user.entity';
import { createTestApp } from './support/app';
import { checkoutBody } from './support/checkout';
import { resetDb } from './support/db';
import { makeProduct, makeUser } from './support/factories';
import { httpClient } from './support/http';

describe('reviews and reports', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  let http: ReturnType<typeof httpClient>;
  let admin: User, seller: User, otherSeller: User, alice: User, bob: User;
  let product: Product, sibling: Product;

  const buy = async (
    user: User,
    bought: Product,
    orderStatus: OrderStatus = 'delivered',
  ): Promise<string> => {
    const { slug } = (await http.post('/orders', checkoutBody([[bought, 1]]), user)).json().order;
    await ds.getRepository(Order).update({ slug }, { orderStatus });
    return slug;
  };
  const postReview = (user: User, reviewed: Product, orderSlug: string, rating = 5, changes: object = {}) =>
    http.post(
      '/reviews',
      { productSlug: reviewed.slug, orderSlug, name: 'Me', message: 'Good', rating, ...changes },
      user,
    );
  const review = async (user: User, reviewed: Product, rating: number) =>
    (await postReview(user, reviewed, await buy(user, reviewed), rating)).json();
  const ratingOf = async ({ slug }: Product) =>
    (await ds.getRepository(Product).findOneByOrFail({ slug })).rating;
  const shopOf = async ({ slug }: User) => (await ds.getRepository(User).findOneByOrFail({ slug })).shop;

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
    alice = await makeUser(ds, { fullName: 'Alice' });
    bob = await makeUser(ds, { fullName: 'Bob' });
    product = await makeProduct(ds, { sellerSlug: seller.slug, addedBy: 'seller', productName: 'Phone' });
    sibling = await makeProduct(ds, { sellerSlug: seller.slug, addedBy: 'seller' });
  });
  afterAll(() => app?.close());

  describe('writing a review', () => {
    it('stores the signed-in user and the real seller, whatever the body says', async () => {
      const orderSlug = await buy(alice, product);
      const claims = { userSlug: bob.slug, sellerSlug: otherSeller.slug };
      expect((await postReview(alice, product, orderSlug, 4, claims)).json()).toMatchObject({
        userSlug: alice.slug,
        sellerSlug: seller.slug,
        rating: 4,
      });
    });

    it('requires a purchase that was delivered', async () => {
      const alices = await buy(alice, product);
      const pending = await buy(bob, product, 'pending');
      expect((await postReview(bob, product, alices)).statusCode).toBe(403);
      expect((await postReview(bob, product, pending)).statusCode).toBe(403);
      expect((await postReview(alice, sibling, alices)).statusCode).toBe(403);
      expect((await postReview(alice, product, 'unknown')).statusCode).toBe(403);
    });

    it('allows one review for each ordered product', async () => {
      const orderSlug = await buy(alice, product);
      expect((await postReview(alice, product, orderSlug)).statusCode).toBe(201);
      expect((await postReview(alice, product, orderSlug)).statusCode).toBe(409);
    });

    it.each([0, 6, 4.5])('rejects a rating of %d', async (rating) => {
      expect((await postReview(alice, product, 'x', rating)).statusCode).toBe(400);
    });
  });

  describe('ratings', () => {
    it('follow the reviews of the product and of the whole shop', async () => {
      await review(alice, product, 5);
      const second = await review(bob, product, 2);
      await review(alice, sibling, 2);
      expect(await ratingOf(product)).toBe(3.5);
      expect(await shopOf(seller)).toEqual({ shopName: 'Best Shop', rating: 3 });

      expect((await http.del(`/reviews/${second.slug}`, admin)).statusCode).toBe(200);
      expect(await ratingOf(product)).toBe(5);
      expect((await shopOf(seller)).rating).toBe(3.5);
    });

    it('stay right when reviews arrive together', async () => {
      const orders = await Promise.all([buy(alice, product), buy(bob, product)]);
      await Promise.all([postReview(alice, product, orders[0], 5), postReview(bob, product, orders[1], 1)]);
      expect(await ratingOf(product)).toBe(3);
    });
  });

  it('keeps a customer whose reviews count towards ratings', async () => {
    const { orderSlug } = await review(alice, product, 5);
    await http.patch(`/orders/${orderSlug}`, { orderStatus: 'declined' }, admin);
    await http.del(`/orders/${orderSlug}`, admin);
    expect((await http.del(`/users/${alice.slug}`, admin)).statusCode).toBe(409);
    expect(await ratingOf(product)).toBe(5);
  });

  it('lets admins hide a review from the product page and its ratings', async () => {
    const hidden = await review(alice, product, 1);
    const shown = await review(bob, product, 5);
    const url = `/reviews/${hidden.slug}`;
    expect((await http.patch(url, { status: 'inactive' }, seller)).statusCode).toBe(403);
    expect((await http.patch(url, { status: 'inactive' }, admin)).json()).toMatchObject({
      status: 'inactive',
    });

    const visible = (await http.get(`/reviews/reviewProducts/${product.slug}`)).json();
    expect(visible.items.map((row: { slug: string }) => row.slug)).toEqual([shown.slug]);
    expect(await ratingOf(product)).toBe(5);
    expect((await shopOf(seller)).rating).toBe(5);

    await http.patch(url, { status: 'active' }, admin);
    expect(await ratingOf(product)).toBe(3);
  });

  describe('reading reviews', () => {
    it('hides the reviews of a product that is not on sale', async () => {
      await review(alice, product, 5);
      await ds.getRepository(Product).update({ slug: product.slug }, { status: 'inactive' });
      expect((await http.get(`/reviews/reviewProducts/${product.slug}`)).statusCode).toBe(404);
    });

    it('does not expose private reviewer details to the public', async () => {
      await review(alice, product, 5);
      const [shown] = (await http.get(`/reviews/reviewProducts/${product.slug}`)).json().items;
      expect(Object.keys(shown.user).sort()).toEqual(['avatar', 'fullName']);
      for (const key of ['orderSlug', 'userSlug']) expect(shown).not.toHaveProperty(key);
    });

    it('lets customers list their own', async () => {
      await review(alice, product, 5);
      const url = `/reviews?userSlug=${alice.slug}`;
      expect((await http.get(url, alice)).json()).toMatchObject({
        items: [{ reviewProducts: { slug: product.slug } }],
        total: 1,
      });
      expect((await http.get(url, bob)).statusCode).toBe(403);
    });

    it('lets sellers read reviews of their products, and admins read all', async () => {
      const { slug } = await review(alice, product, 5);
      const house = await makeProduct(ds);
      await review(bob, house, 3);

      const forSeller = `/reviews/findAllForSeller/${seller.slug}?search=ALI`;
      expect((await http.get(forSeller, seller)).json()).toMatchObject({
        items: [{ slug, user: { email: alice.email } }],
        total: 1,
      });
      expect((await http.get(forSeller, otherSeller)).statusCode).toBe(403);
      const forAdmin = '/reviews/findAllForAdmin?sortBy=fullName&sortType=desc';
      expect((await http.get(forAdmin, admin)).json()).toMatchObject({
        items: [{ user: { fullName: 'Bob' } }, { user: { fullName: 'Alice' } }],
        total: 2,
      });
      expect((await http.get(forAdmin, seller)).statusCode).toBe(403);

      expect((await http.get(`/reviews/${slug}`, seller)).json().reviewProducts.productName).toBe('Phone');
      expect((await http.get(`/reviews/${slug}`, otherSeller)).statusCode).toBe(403);
      expect((await http.del(`/reviews/${slug}`, seller)).statusCode).toBe(403);
    });
  });

  describe('reports', () => {
    const report = async (user: User, reported: Product) =>
      (
        await http.post(
          '/reporteditems',
          { productSlug: reported.slug, userSlug: bob.slug, title: 'Fake', note: 'Not real' },
          user,
        )
      ).json();

    it('go to the seller of the product and to admins', async () => {
      const mine = await report(alice, product);
      expect(mine).toMatchObject({ userSlug: alice.slug, title: 'Fake' });
      await report(alice, await makeProduct(ds));

      const forSeller = `/reporteditems/findAllForSeller/${seller.slug}`;
      expect((await http.get(forSeller, seller)).json().items).toMatchObject([
        { slug: mine.slug, reportedProducts: { productName: 'Phone' }, user: { fullName: 'Alice' } },
      ]);
      expect((await http.get(forSeller, otherSeller)).statusCode).toBe(403);
      expect(
        (await http.get('/reporteditems/findAllForAdmin?search=alice&limit=1', admin)).json(),
      ).toMatchObject({
        items: [expect.anything()],
        total: 2,
      });
      expect((await http.get('/reporteditems/findAllForAdmin', seller)).statusCode).toBe(403);
    });

    it('can be read by the seller and deleted by admins', async () => {
      const url = `/reporteditems/${(await report(alice, product)).slug}`;
      expect((await http.get(url, seller)).json().user.email).toBe(alice.email);
      expect((await http.get(url, otherSeller)).statusCode).toBe(403);
      expect((await http.get(url, alice)).statusCode).toBe(403);
      expect((await http.del(url, seller)).statusCode).toBe(403);
      expect((await http.del(url, admin)).statusCode).toBe(200);
      expect((await http.get(url, admin)).statusCode).toBe(404);
    });
  });
});
