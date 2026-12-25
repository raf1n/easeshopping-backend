import type { NestNodeApplication } from '@nestjs/platform-node';
import { DataSource, EntityManager, type EntityTarget, type ObjectLiteral } from 'typeorm';
import { User } from '../src/modules/accounts/users/entities/user.entity';
import { Product } from '../src/modules/catalog/products/entities/product.entity';
import { Coupon } from '../src/modules/sales/coupons/entities/coupon.entity';
import { createTestApp } from './support/app';
import { resetDb } from './support/db';
import { makeCoupon, makeProduct, makeUser } from './support/factories';
import { httpClient } from './support/http';

/** Another request changes the row just before the edit saves it. The edit must not undo that. */
describe('edits that overlap with another change', () => {
  let app: NestNodeApplication;
  let ds: DataSource;
  let http: ReturnType<typeof httpClient>;
  let admin: User, seller: User;

  beforeAll(async () => {
    app = await createTestApp();
    ds = app.get(DataSource);
    http = httpClient(app);
  });
  beforeEach(async () => {
    await resetDb(app);
    admin = await makeUser(ds, { role: 'admin' });
    seller = await makeUser(ds, { role: 'seller', shop: { shopName: 'Shop' } });
  });
  afterAll(() => app?.close());

  /** Lets another request change the row after the edit has read it, and just before it saves. */
  async function editDuring<T extends ObjectLiteral>(
    entity: EntityTarget<T>,
    slug: string,
    change: Partial<T>,
    edit: () => Promise<{ statusCode: number }>,
  ): Promise<T> {
    const repository = ds.getRepository(entity);
    const save = EntityManager.prototype.save;
    let changing: Promise<unknown>;
    const spy = jest.spyOn(EntityManager.prototype, 'save').mockImplementationOnce(async function (
      this: EntityManager,
      ...args: unknown[]
    ) {
      changing = repository.update({ slug } as never, change);
      // Not awaited: when the edit has locked the row, the change waits for the edit.
      await new Promise((resolve) => setTimeout(resolve, 150));
      return Reflect.apply(save, this, args) as unknown;
    });
    expect((await edit()).statusCode).toBe(200);
    spy.mockRestore();
    await changing;
    return repository.findOneByOrFail({ slug } as never);
  }

  it('keeps the stock that a sale has taken', async () => {
    const { slug } = await makeProduct(ds, { stock: 10 });
    const saved = await editDuring(Product, slug, { stock: 1 }, () =>
      http.patch(`/products/${slug}`, { description: 'New' }, admin),
    );
    expect(saved).toMatchObject({ stock: 1, description: 'New' });
  });

  it('keeps the count of coupon uses', async () => {
    const { slug } = await makeCoupon(ds);
    const saved = await editDuring(Coupon, slug, { applyQty: 4 }, () =>
      http.patch(`/coupon/${slug}`, { name: 'New' }, admin),
    );
    expect(saved).toMatchObject({ applyQty: 4, name: 'New' });
  });

  it('keeps a seller blocked', async () => {
    const { slug, email } = seller;
    const saved = await editDuring(User, slug, { status: 'inactive' }, () =>
      http.patch(`/users/profile/${email}`, { shop: { shopAddress: 'Dhaka' } }, admin),
    );
    expect(saved).toMatchObject({ status: 'inactive', shop: { shopName: 'Shop', shopAddress: 'Dhaka' } });
  });
});
