import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WithdrawMethodsModule } from '../withdraw-methods/withdraw-methods.module';
import { Withdraw } from './entities/withdraw.entity';
import { WithdrawsController } from './withdraws.controller';
import { WithdrawsService } from './withdraws.service';

@Module({
  imports: [TypeOrmModule.forFeature([Withdraw]), WithdrawMethodsModule],
  controllers: [WithdrawsController],
  providers: [WithdrawsService],
})
export class WithdrawsModule {}
