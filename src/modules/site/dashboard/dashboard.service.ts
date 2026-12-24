import { Injectable } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { EntityManager } from 'typeorm';
import type { ListQueryDto } from '../../../common/dto/list-query.dto';
import { startOfShopDay } from '../../../common/utils/shop-day';
import { Brand } from '../../catalog/brands/entities/brand.entity';
import { Category } from '../../catalog/categories/entities/category.entity';
import { Order } from '../../sales/orders/entities/order.entity';
import { OrdersService } from '../../sales/orders/orders.service';
import { Product } from '../../catalog/products/entities/product.entity';
import { ReportedItem } from '../../feedback/reported-items/entities/reported-item.entity';
import { Review } from '../../feedback/reviews/entities/review.entity';
import { User } from '../../accounts/users/entities/user.entity';
import type { DashboardSummary } from './dto/dashboard.dto';

@Injectable()
export class DashboardService {
  constructor(
    @InjectEntityManager() private readonly manager: EntityManager,
    private readonly ordersService: OrdersService,
  ) {}

  async getSummary(query: ListQueryDto): Promise<DashboardSummary> {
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
      this.ordersService.findPlacedSince(startOfShopDay(new Date()), query),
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
}
