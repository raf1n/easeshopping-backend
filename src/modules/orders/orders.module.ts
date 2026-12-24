import { Module } from '@nestjs/common';
import { CouponsModule } from '../coupons/coupons.module';
import { SslCommerzGateway } from '../payments/sslcommerz.gateway';
import { ProductsModule } from '../products/products.module';
import { CheckoutService } from './checkout.service';
import { OrderStatusService } from './order-status.service';
import { OrdersController } from './orders.controller';

@Module({
  imports: [ProductsModule, CouponsModule],
  controllers: [OrdersController],
  providers: [CheckoutService, OrderStatusService, SslCommerzGateway],
})
export class OrdersModule {}
