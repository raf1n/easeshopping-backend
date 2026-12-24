import { nanoid } from 'nanoid';
import type { DataSource } from 'typeorm';
import { Brand } from '../../src/modules/brands/entities/brand.entity';
import { Category } from '../../src/modules/categories/entities/category.entity';
import { Coupon } from '../../src/modules/coupons/entities/coupon.entity';
import { Product } from '../../src/modules/products/entities/product.entity';
import { SubCategory } from '../../src/modules/sub-categories/entities/sub-category.entity';
import { User } from '../../src/modules/users/entities/user.entity';

export function makeUser(ds: DataSource, values: Partial<User> = {}): Promise<User> {
  const id = nanoid(8);
  return ds.getRepository(User).save({
    slug: `user_${id}`,
    email: `${id.toLowerCase()}@example.com`,
    fullName: 'Test User',
    role: 'buyer',
    status: 'active',
    ...values,
  });
}

export function makeCategory(ds: DataSource, values: Partial<Category> = {}): Promise<Category> {
  const id = nanoid(8);
  return ds
    .getRepository(Category)
    .save({ cat_slug: `cat_${id}`, cat_name: `Category ${id}`, cat_status: 'active', ...values });
}

export function makeSubCategory(
  ds: DataSource,
  values: Partial<SubCategory> & Pick<SubCategory, 'cat_slug'>,
): Promise<SubCategory> {
  const id = nanoid(8);
  return ds
    .getRepository(SubCategory)
    .save({ slug: `sub_${id}`, subcat_name: `Sub ${id}`, subcat_status: 'active', ...values });
}

export function makeBrand(ds: DataSource, values: Partial<Brand> = {}): Promise<Brand> {
  const id = nanoid(8);
  return ds
    .getRepository(Brand)
    .save({ slug: `brand_${id}`, name: `Brand ${id}`, status: 'active', ...values });
}

export async function makeProduct(ds: DataSource, values: Partial<Product> = {}): Promise<Product> {
  const id = nanoid(8);
  const catSlug = values.catSlug ?? (await makeCategory(ds)).cat_slug;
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
    items_number: 5,
    expired_date: '2099-12-31',
    minimum_purchase: 0,
    status: 'active',
    ...values,
  });
}
