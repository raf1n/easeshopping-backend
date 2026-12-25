import { Injectable } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { EntityManager, MoreThanOrEqual } from 'typeorm';
import type { PagedQueryDto } from '../../../common/dto/list-query.dto';
import { startOfShopDay, startOfShopMonth, startOfShopYear } from '../../../common/utils/shop-day';
import { Brand } from '../../catalog/brands/entities/brand.entity';
import { Category } from '../../catalog/categories/entities/category.entity';
import { Order } from '../../sales/orders/entities/order.entity';
import { OrdersService } from '../../sales/orders/orders.service';
import { SalesService } from '../../sales/orders/sales.service';
import { Product } from '../../catalog/products/entities/product.entity';
import { ReportedItem } from '../../feedback/reported-items/entities/reported-item.entity';
import { Review } from '../../feedback/reviews/entities/review.entity';
import { User } from '../../accounts/users/entities/user.entity';
import type { DashboardSummary, SellerSummary } from './dto/dashboard.dto';

@Injectable()
export class DashboardService {
  constructor(
    @InjectEntityManager() private readonly manager: EntityManager,
    private readonly ordersService: OrdersService,
    private readonly salesService: SalesService,
  ) {}

  async getSummary(query: PagedQueryDto): Promise<DashboardSummary> {
    const [
      allOrdersCount,
      pendingOrdersCount,
      completedOrdersCount,
      declinedOrdersCount,
      usersCount,
      productCount,
      brandCount,
      categoryCount,
      reviewCount,
      reportedCount,
      todayNewOrders,
    ] = await Promise.all([
      this.manager.count(Order),
      this.manager.countBy(Order, { orderStatus: 'pending' }),
      this.manager.countBy(Order, { orderStatus: 'completed' }),
      this.manager.countBy(Order, { orderStatus: 'declined' }),
      this.manager.count(User),
      this.manager.count(Product),
      this.manager.count(Brand),
      this.manager.count(Category),
      this.manager.count(Review),
      this.manager.count(ReportedItem),
      this.ordersService.findForAdmin(query, startOfShopDay(new Date())),
    ]);
    return {
      allOrdersCount,
      pendingOrdersCount,
      completedOrdersCount,
      declinedOrdersCount,
      usersCount,
      productCount,
      brandCount,
      categoryCount,
      reviewCount,
      reportedCount,
      todayNewOrders,
    };
  }

  async getSellerSummary(sellerSlug: string): Promise<SellerSummary> {
    const now = new Date();
    const items = { sellerSlug };
    const salesSince = (since?: Date) => this.salesService.findSales(sellerSlug, { since });
    const [
      allOrdersCount,
      pendingOrdersCount,
      completedOrdersCount,
      declinedOrdersCount,
      todayOrdersCount,
      productCount,
      reviewCount,
      reportedCount,
      today,
      thisMonth,
      thisYear,
      total,
    ] = await Promise.all([
      this.manager.countBy(Order, { items }),
      this.manager.countBy(Order, { items, orderStatus: 'pending' }),
      this.manager.countBy(Order, { items, orderStatus: 'completed' }),
      this.manager.countBy(Order, { items, orderStatus: 'declined' }),
      this.manager.countBy(Order, { items, createdAt: MoreThanOrEqual(startOfShopDay(now)) }),
      this.manager.countBy(Product, { sellerSlug }),
      this.manager.countBy(Review, { sellerSlug }),
      this.manager.countBy(ReportedItem, { reportedProducts: { sellerSlug } }),
      salesSince(startOfShopDay(now)),
      salesSince(startOfShopMonth(now)),
      salesSince(startOfShopYear(now)),
      salesSince(),
    ]);
    return {
      allOrdersCount,
      pendingOrdersCount,
      completedOrdersCount,
      declinedOrdersCount,
      todayOrdersCount,
      productCount,
      reviewCount,
      reportedCount,
      sales: { today, thisMonth, thisYear, total },
    };
  }
}
