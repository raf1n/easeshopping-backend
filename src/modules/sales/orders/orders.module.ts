import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CouponsModule } from '../coupons/coupons.module';
import { PaymentsModule } from '../payments/payments.module';
import { ProductsModule } from '../../catalog/products/products.module';
import { User } from '../../accounts/users/entities/user.entity';
import { CheckoutService } from './checkout/checkout.service';
import { OrderItem } from './entities/order-item.entity';
import { Order } from './entities/order.entity';
import { OrderStatusService } from './order-status.service';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { SalesService } from './sales.service';
import { PaymentCallbackController } from './payment/payment-callback.controller';
import { PaymentCallbackService } from './payment/payment-callback.service';
import { UnpaidOrdersController } from './payment/unpaid-orders.controller';
import { UnpaidOrdersService } from './payment/unpaid-orders.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderItem, User]),
    ProductsModule,
    CouponsModule,
    PaymentsModule,
  ],
  controllers: [OrdersController, PaymentCallbackController, UnpaidOrdersController],
  providers: [
    CheckoutService,
    OrdersService,
    OrderStatusService,
    SalesService,
    PaymentCallbackService,
    UnpaidOrdersService,
  ],
  exports: [OrdersService, SalesService],
})
export class OrdersModule {}
