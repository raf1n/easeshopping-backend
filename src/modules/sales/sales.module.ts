import { Module } from '@nestjs/common';
import { CartModule } from './cart/cart.module';
import { CouponsModule } from './coupons/coupons.module';
import { OrdersModule } from './orders/orders.module';
import { PaymentsModule } from './payments/payments.module';
import { WishlistModule } from './wishlist/wishlist.module';

@Module({
  imports: [CartModule, WishlistModule, CouponsModule, OrdersModule, PaymentsModule],
})
export class SalesModule {}
