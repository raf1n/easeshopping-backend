import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CouponsModule } from '../coupons/coupons.module';
import { SslCommerzGateway } from '../payments/sslcommerz.gateway';
import { ProductsModule } from '../products/products.module';
import { User } from '../users/entities/user.entity';
import { CheckoutService } from './checkout.service';
import { Order } from './entities/order.entity';
import { OrderStatusService } from './order-status.service';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { PaymentCallbackController } from './payment-callback.controller';
import { PaymentCallbackService } from './payment-callback.service';
import { UnpaidOrdersService } from './unpaid-orders.service';

@Module({
  imports: [TypeOrmModule.forFeature([Order, User]), ProductsModule, CouponsModule],
  controllers: [OrdersController, PaymentCallbackController],
  providers: [
    CheckoutService,
    OrdersService,
    OrderStatusService,
    PaymentCallbackService,
    SslCommerzGateway,
    UnpaidOrdersService,
  ],
  exports: [OrdersService],
})
export class OrdersModule {}
