import { Module } from '@nestjs/common';
import { SellerApplicationsModule } from './applications/seller-applications.module';
import { WithdrawMethodsModule } from './withdraw-methods/withdraw-methods.module';
import { WithdrawsModule } from './withdraws/withdraws.module';

@Module({
  imports: [SellerApplicationsModule, WithdrawsModule, WithdrawMethodsModule],
})
export class SellersModule {}
