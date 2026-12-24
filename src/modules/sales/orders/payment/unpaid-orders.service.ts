import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { Order } from '../entities/order.entity';
import { PaymentCallbackService } from './payment-callback.service';

const TIME_TO_PAY_MS = 60 * 60 * 1000;

/** Closes online orders whose customer left without paying, so that their stock can be sold again. */
@Injectable()
export class UnpaidOrdersService {
  private readonly logger = new Logger(UnpaidOrdersService.name);

  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    private readonly payments: PaymentCallbackService,
  ) {}

  /** Safe to run in several app instances at once, because each order can only be closed once. */
  @Cron(CronExpression.EVERY_10_MINUTES)
  async closeAbandoned(): Promise<void> {
    const abandoned = await this.orders.find({
      select: { transactionId: true },
      where: {
        paymentMethod: 'ssl',
        orderStatus: 'pending',
        paymentStatus: 'pending',
        createdAt: LessThan(new Date(Date.now() - TIME_TO_PAY_MS)),
      },
    });
    for (const { transactionId } of abandoned) await this.close(transactionId);
  }

  /** An order that cannot be closed now is tried again on the next run. */
  private async close(transactionId: string): Promise<void> {
    try {
      await this.payments.abandon(transactionId);
    } catch (error) {
      this.logger.error(`Could not close unpaid order ${transactionId}`, error);
    }
  }
}
