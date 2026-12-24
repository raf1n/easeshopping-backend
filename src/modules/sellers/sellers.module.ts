import { Module } from '@nestjs/common';
import { WithdrawMethodsModule } from './withdraw-methods/withdraw-methods.module';
import { WithdrawsModule } from './withdraws/withdraws.module';

@Module({
  imports: [WithdrawsModule, WithdrawMethodsModule],
})
export class SellersModule {}
