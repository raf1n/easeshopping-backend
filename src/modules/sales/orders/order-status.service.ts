import { ConflictException, Injectable } from '@nestjs/common';
import { DataSource, MoreThan, type EntityManager } from 'typeorm';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import { Coupon } from '../coupons/entities/coupon.entity';
import { Inventory } from '../../catalog/inventories/entities/inventory.entity';
import { Product } from '../../catalog/products/entities/product.entity';
import type { UpdateOrderDto } from './dto/update-order.dto';
import { OrderItem } from './entities/order-item.entity';
import { CLOSED_STATUSES, Order, type ClosedStatus, type OrderStatus } from './entities/order.entity';

@Injectable()
export class OrderStatusService {
  constructor(private readonly dataSource: DataSource) {}

  /** Changes an order by hand. A closed order stays closed, because its stock may be sold again. */
  update(slug: string, { orderStatus, paymentStatus }: UpdateOrderDto): Promise<Order> {
    return this.dataSource.transaction(async (manager) => {
      const order = await lockOrder(manager, slug);
      if (orderStatus && orderStatus !== order.orderStatus) {
        if (order.stockReleased) throw new ConflictException(`This order is already ${order.orderStatus}`);
        if (isClosed(orderStatus)) await this.release(manager, slug, orderStatus);
        else await manager.update(Order, { slug }, { orderStatus });
      }
      if (paymentStatus) await manager.update(Order, { slug }, { paymentStatus });
      return manager.findOneByOrFail(Order, { slug });
    });
  }

  /**
   * Closes an order and returns its stock and coupon use.
   * Returns false when that already happened, so stock can never come back twice.
   */
  async release(manager: EntityManager, orderSlug: string, orderStatus: ClosedStatus): Promise<boolean> {
    const order = await lockOrder(manager, orderSlug);
    if (order.stockReleased) return false;

    await this.returnStock(manager, orderSlug);
    if (order.couponSlug) {
      await manager.decrement(Coupon, { slug: order.couponSlug, applyQty: MoreThan(0) }, 'applyQty', 1);
    }
    await manager.update(Order, { slug: orderSlug }, { orderStatus, stockReleased: true });
    return true;
  }

  private async returnStock(manager: EntityManager, orderSlug: string) {
    // The same order as checkout uses, so that the two cannot block each other.
    const items = await manager.find(OrderItem, { where: { orderSlug }, order: { productSlug: 'ASC' } });
    for (const { productSlug, quantity } of items) {
      if (!productSlug) continue; // The product was deleted.
      await manager.increment(Product, { slug: productSlug }, 'stock', quantity);
      await manager.insert(Inventory, { slug: uniqueSlug('stock'), productSlug, quantity, type: 'stockIn' });
    }
  }
}

function lockOrder(manager: EntityManager, slug: string): Promise<Order> {
  return manager.findOneOrFail(Order, { where: { slug }, lock: { mode: 'pessimistic_write' } });
}

function isClosed(status: OrderStatus): status is ClosedStatus {
  return CLOSED_STATUSES.includes(status as ClosedStatus);
}
