import type { Product } from '../../src/modules/catalog/products/entities/product.entity';

export type CheckoutLine = [product: Product, quantity: number];

export const SHIPPING = 50;

/** The order that the storefront sends for these products, paid in cash unless `changes` says otherwise. */
export function checkoutBody(lines: CheckoutLine[], changes: object = {}) {
  const cents = lines.reduce(
    (sum, [product, quantity]) => sum + Math.round((product.offerPrice || product.price) * 100) * quantity,
    0,
  );
  return {
    paymentMethod: 'cod',
    address: { country: 'Bangladesh', state: 'Dhaka', city: 'Banani', address: 'Road 11' },
    productList: lines.map(([product, quantity]) => ({ ...product, quantity })),
    subTotal: cents / 100,
    total: cents / 100 + SHIPPING,
    ...changes,
  };
}
