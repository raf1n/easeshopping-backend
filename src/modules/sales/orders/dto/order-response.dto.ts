import { OmitType, PickType } from '@nestjs/swagger';
import { PageOf } from '../../../../common/dto/page.dto';
import { Product } from '../../../catalog/products/entities/product.entity';
import { PublicSeller } from '../../../accounts/users/dto/user-response.dto';
import { User } from '../../../accounts/users/entities/user.entity';
import type { OrderItem } from '../entities/order-item.entity';
import { Order } from '../entities/order.entity';

export class PlacedOrder {
  order: Order;

  /** Where the customer pays. Null when the order is not paid online. */
  paymentUrl: string | null;
}

/** A product as it was when it was ordered. */
export class OrderedProduct extends OmitType(Product, [
  'category',
  'subCategory',
  'brand',
  'seller',
] as const) {
  quantity: number;
}

export class OrderDetails extends OmitType(Order, ['items', 'userData', 'coupon'] as const) {
  productList: OrderedProduct[];
}

/** The customer, as sellers and admins see them on an order. */
export class OrderCustomer extends PickType(User, ['slug', 'fullName', 'email', 'phone', 'role'] as const) {}

export class OrderWithCustomer extends OrderDetails {
  userData: OrderCustomer;
}

export class CustomerOrderPage extends PageOf(OrderDetails) {}

export class AdminOrderPage extends PageOf(OrderWithCustomer) {}

/**
 * One seller's part of an order. `productList` and `total` leave out other sellers' products.
 * The fields left out would tell what others sold, and the transaction ID could cancel the whole order.
 */
export class SellerOrder extends OmitType(OrderWithCustomer, [
  'subTotal',
  'discount',
  'couponSlug',
  'transactionId',
] as const) {}

export class SellerOrderPage extends PageOf(SellerOrder) {}

export class SellerOrderDetails extends SellerOrder {
  sellerData: PublicSeller;
}

export function toOrderDetails({ items, userData, coupon, ...order }: Order): OrderDetails {
  return { ...order, productList: items.map(toOrderedProduct) };
}

export function toOrderWithCustomer(order: Order): OrderWithCustomer {
  const { slug, fullName, email, phone, role } = order.userData;
  return { ...toOrderDetails(order), userData: { slug, fullName, email, phone, role } };
}

function toOrderedProduct({ snapshot, quantity }: OrderItem): OrderedProduct {
  return { ...snapshot, quantity };
}
