import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersModule } from '../../sales/orders/orders.module';
import { WithdrawMethodsModule } from '../withdraw-methods/withdraw-methods.module';
import { Withdraw } from './entities/withdraw.entity';
import { WithdrawsController } from './withdraws.controller';
import { WithdrawsService } from './withdraws.service';

@Module({
  imports: [TypeOrmModule.forFeature([Withdraw]), OrdersModule, WithdrawMethodsModule],
  controllers: [WithdrawsController],
  providers: [WithdrawsService],
})
export class WithdrawsModule {}
