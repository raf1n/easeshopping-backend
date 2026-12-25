import { nanoid } from 'nanoid';
import type { DataSource } from 'typeorm';
import { Password } from '../../src/modules/accounts/auth/passwords/password.entity';
import { Brand } from '../../src/modules/catalog/brands/entities/brand.entity';
import { Category } from '../../src/modules/catalog/categories/entities/category.entity';
import { Coupon } from '../../src/modules/sales/coupons/entities/coupon.entity';
import { Product } from '../../src/modules/catalog/products/entities/product.entity';
import { SubCategory } from '../../src/modules/catalog/sub-categories/entities/sub-category.entity';
import { User } from '../../src/modules/accounts/users/entities/user.entity';
import { passwordHash } from './passwords';

/** A verified user. Their password is `PASSWORD`. */
export async function makeUser(ds: DataSource, values: Partial<User> = {}): Promise<User> {
  const id = nanoid(8);
  const user = await ds.getRepository(User).save({
    slug: `user_${id}`,
    email: `${id.toLowerCase()}@example.com`,
    fullName: 'Test User',
    role: 'buyer',
    status: 'active',
    emailVerified: true,
    ...values,
  });
  await ds.getRepository(Password).insert({ userId: user.id, hash: await passwordHash });
  return user;
}

export function makeCategory(ds: DataSource, values: Partial<Category> = {}): Promise<Category> {
  const id = nanoid(8);
  return ds
    .getRepository(Category)
    .save({ catSlug: `cat_${id}`, catName: `Category ${id}`, catStatus: 'active', ...values });
}

export function makeSubCategory(
  ds: DataSource,
  values: Partial<SubCategory> & Pick<SubCategory, 'catSlug'>,
): Promise<SubCategory> {
  const id = nanoid(8);
  return ds
    .getRepository(SubCategory)
    .save({ slug: `sub_${id}`, subcatName: `Sub ${id}`, subcatStatus: 'active', ...values });
}

export function makeBrand(ds: DataSource, values: Partial<Brand> = {}): Promise<Brand> {
  const id = nanoid(8);
  return ds
    .getRepository(Brand)
    .save({ slug: `brand_${id}`, name: `Brand ${id}`, status: 'active', ...values });
}

export async function makeProduct(ds: DataSource, values: Partial<Product> = {}): Promise<Product> {
  const id = nanoid(8);
  const catSlug = values.catSlug ?? (await makeCategory(ds)).catSlug;
  return ds.getRepository(Product).save({
    slug: `product_${id}`,
    productName: `Product ${id}`,
    price: 100,
    stock: 10,
    description: 'A product',
    imageURL: ['https://example.com/a.png'],
    status: 'active',
    approvalStatus: 'approved',
    addedBy: 'admin',
    ...values,
    catSlug,
  });
}

export function makeCoupon(ds: DataSource, values: Partial<Coupon> = {}): Promise<Coupon> {
  const id = nanoid(8);
  return ds.getRepository(Coupon).save({
    slug: `coupon_${id}`,
    name: 'Test coupon',
    code: `CODE${id}`,
    discount: { role: 'amount', value: 10 },
    itemsNumber: 5,
    expiredDate: '2099-12-31',
    minimumPurchase: 0,
    status: 'active',
    ...values,
  });
}
