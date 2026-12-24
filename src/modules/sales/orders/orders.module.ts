import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CouponsModule } from '../coupons/coupons.module';
import { PaymentsModule } from '../payments/payments.module';
import { ProductsModule } from '../../catalog/products/products.module';
import { User } from '../../accounts/users/entities/user.entity';
import { CheckoutService } from './checkout/checkout.service';
import { Order } from './entities/order.entity';
import { OrderStatusService } from './order-status.service';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { PaymentCallbackController } from './payment/payment-callback.controller';
import { PaymentCallbackService } from './payment/payment-callback.service';
import { UnpaidOrdersService } from './payment/unpaid-orders.service';

@Module({
  imports: [TypeOrmModule.forFeature([Order, User]), ProductsModule, CouponsModule, PaymentsModule],
  controllers: [OrdersController, PaymentCallbackController],
  providers: [
    CheckoutService,
    OrdersService,
    OrderStatusService,
    PaymentCallbackService,
    UnpaidOrdersService,
  ],
  exports: [OrdersService],
})
export class OrdersModule {}
