import { AdminOrderPage } from '../../../sales/orders/dto/order-response.dto';
import { Sales } from '../../../sales/orders/dto/sales.dto';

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
  todayNewOrders: AdminOrderPage;
}

/** Sales by when the order was placed, in the shop's own days, months and years. */
export class SalesByPeriod {
  today: Sales;
  thisMonth: Sales;
  thisYear: Sales;
  total: Sales;
}

/** One seller's figures. The orders are those that contain one of their products. */
export class SellerSummary {
  allOrdersCount: number;
  pendingOrdersCount: number;
  completedOrdersCount: number;
  declinedOrdersCount: number;
  todayOrdersCount: number;
  productCount: number;
  reviewCount: number;
  reportedCount: number;
  sales: SalesByPeriod;
}
