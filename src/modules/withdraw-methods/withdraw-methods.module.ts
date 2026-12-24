import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WithdrawMethod } from './entities/withdraw-method.entity';
import { WithdrawMethodsController } from './withdraw-methods.controller';
import { WithdrawMethodsService } from './withdraw-methods.service';

@Module({
  imports: [TypeOrmModule.forFeature([WithdrawMethod])],
  controllers: [WithdrawMethodsController],
  providers: [WithdrawMethodsService],
  exports: [WithdrawMethodsService],
})
export class WithdrawMethodsModule {}
