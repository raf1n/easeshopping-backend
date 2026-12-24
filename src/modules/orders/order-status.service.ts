import { Injectable } from '@nestjs/common';
import { MoreThan, type EntityManager } from 'typeorm';
import { uniqueSlug } from '../../common/utils/unique-slug';
import { Coupon } from '../coupons/entities/coupon.entity';
import { Inventory } from '../inventories/entities/inventory.entity';
import { Product } from '../products/entities/product.entity';
import { OrderItem } from './entities/order-item.entity';
import { Order } from './entities/order.entity';

@Injectable()
export class OrderStatusService {
  /**
   * Closes an order and returns its stock and coupon use.
   * Returns false when that already happened, so stock can never come back twice.
   */
  async release(
    manager: EntityManager,
    orderSlug: string,
    orderStatus: 'cancelled' | 'declined',
  ): Promise<boolean> {
    const order = await manager.findOneOrFail(Order, {
      where: { slug: orderSlug },
      lock: { mode: 'pessimistic_write' },
    });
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
