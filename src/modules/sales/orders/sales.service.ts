import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, type EntityManager } from 'typeorm';
import type { Sales } from './dto/sales.dto';
import { OrderItem } from './entities/order-item.entity';

@Injectable()
export class SalesService {
  constructor(@InjectRepository(OrderItem) private readonly items: Repository<OrderItem>) {}

  /** What a seller sold through completed orders. The shop, not the seller, pays for coupons. */
  findSales(
    sellerSlug: string,
    { since, manager = this.items.manager }: { since?: Date; manager?: EntityManager } = {},
  ): Promise<Sales> {
    const qb = manager
      .createQueryBuilder(OrderItem, 'item')
      .innerJoin('item.order', 'order')
      .select('COALESCE(SUM(item.quantity), 0)::int', 'quantity')
      .addSelect('COALESCE(SUM(item.quantity * item.unitPrice), 0)::float8', 'amount')
      .where('item.sellerSlug = :sellerSlug', { sellerSlug })
      .andWhere(`order.orderStatus = 'completed'`);
    if (since) qb.andWhere('order.createdAt >= :since', { since });
    return qb.getRawOne<Sales>();
  }
}
