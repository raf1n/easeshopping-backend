import { Injectable } from '@nestjs/common';
import { InjectEntityManager } from '@nestjs/typeorm';
import { EntityManager } from 'typeorm';
import type { ListQueryDto } from '../../common/dto/list-query.dto';
import { Brand } from '../brands/entities/brand.entity';
import { Category } from '../categories/entities/category.entity';
import { Order } from '../orders/entities/order.entity';
import { OrdersService } from '../orders/orders.service';
import { Product } from '../products/entities/product.entity';
import { ReportedItem } from '../reported-items/entities/reported-item.entity';
import { Review } from '../reviews/entities/review.entity';
import { User } from '../users/entities/user.entity';
import type { DashboardSummary } from './dto/dashboard.dto';

@Injectable()
export class DashboardService {
  constructor(
    @InjectEntityManager() private readonly manager: EntityManager,
    private readonly ordersService: OrdersService,
  ) {}

  async getSummary(query: ListQueryDto): Promise<DashboardSummary> {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    return {
      allOrdersCount: await this.manager.count(Order),
      pendingOrdersCount: await this.manager.countBy(Order, { orderStatus: 'pending' }),
      completedOrdersCount: await this.manager.countBy(Order, { orderStatus: 'completed' }),
      declinedOrdersCount: await this.manager.countBy(Order, { orderStatus: 'declined' }),
      usersCount: await this.manager.count(User),
      productCount: await this.manager.count(Product),
      brandCount: await this.manager.count(Brand),
      categoryCount: await this.manager.count(Category),
      reviewCount: await this.manager.count(Review),
      reportedCount: await this.manager.count(ReportedItem),
      todayNewOrders: await this.ordersService.findPlacedSince(startOfToday, query),
    };
  }
}
