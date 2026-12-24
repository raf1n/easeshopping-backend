import { OrderWithCustomer } from '../../../sales/orders/dto/order-response.dto';

export class DashboardSummary {
  allOrdersCount: number;
  pendingOrdersCount: number;
  completedOrdersCount: number;
  declinedOrdersCount: number;
  usersCount: number;
  productCount: number;
  brandCount: number;
  categoryCount: number;
  reviewCount: number;
  reportedCount: number;
  todayNewOrders: OrderWithCustomer[];
}
