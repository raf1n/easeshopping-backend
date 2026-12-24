import { ApiProperty, getSchemaPath, OmitType, PickType } from '@nestjs/swagger';
import { MessageResponse } from '../../../common/dto/message-response.dto';
import { Product } from '../../products/entities/product.entity';
import { PublicSeller } from '../../users/dto/user-response.dto';
import { User } from '../../users/entities/user.entity';
import type { OrderItem } from '../entities/order-item.entity';
import { Order } from '../entities/order.entity';

export class PlaceOrderResponse extends MessageResponse {
  /** The order, or the address of the payment page. Missing when the payment page failed. */
  @ApiProperty({ required: false, oneOf: [{ $ref: getSchemaPath(Order) }, { type: 'string' }] })
  data?: Order | string;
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

export class OrderDetails extends OmitType(Order, ['items', 'userData'] as const) {
  productList: OrderedProduct[];
}

export class CustomerOrders extends MessageResponse {
  data: OrderDetails[];
}

/** The customer, as sellers and admins see them on an order. */
export class OrderCustomer extends PickType(User, ['slug', 'fullName', 'email', 'phone', 'role'] as const) {}

export class OrderWithCustomer extends OrderDetails {
  userData: OrderCustomer;
}

export class AdminOrders {
  allOrdersData: OrderWithCustomer[];
  allOrdersCount: number;
  filteredOrdersData: OrderWithCustomer[];
  filteredOrdersCount: number;
}

/** One seller's part of an order. `productList` and `total` leave out other sellers' products. */
export class SellerOrder extends OrderWithCustomer {}

export class SellerOrderDetails extends SellerOrder {
  sellerData: PublicSeller;
}

export function toOrderDetails({ items, userData, ...order }: Order): OrderDetails {
  return { ...order, productList: items.map(toOrderedProduct) };
}

export function toOrderWithCustomer(order: Order): OrderWithCustomer {
  const { slug, fullName, email, phone, role } = order.userData;
  return { ...toOrderDetails(order), userData: { slug, fullName, email, phone, role } };
}

function toOrderedProduct({ snapshot, quantity }: OrderItem): OrderedProduct {
  return { ...snapshot, quantity };
}
