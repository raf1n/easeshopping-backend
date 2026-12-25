import { Injectable, Logger } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';
import { CartItem } from '../../cart/entities/cart-item.entity';
import { Payment } from '../../payments/entities/payment.entity';
import {
  SslCommerzGateway,
  SUCCESSFUL_STATUSES,
  type ValidatedPayment,
} from '../../payments/sslcommerz.gateway';
import { Order } from '../entities/order.entity';
import { OrderStatusService } from '../order-status.service';
import { toCents } from '../checkout/pricing';

/** `late` means that real money arrived for an order that is closed or already paid. */
export type PaymentOutcome = 'paid' | 'rejected' | 'late';

/** Handles reports from the payment page. Anyone can send one, so none of them is believed. */
@Injectable()
export class PaymentCallbackService {
  private readonly logger = new Logger(PaymentCallbackService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly gateway: SslCommerzGateway,
    private readonly orderStatus: OrderStatusService,
  ) {}

  /**
   * Marks the order paid, but only when the gateway itself confirms the payment.
   * Fails with `GatewayUnavailableError` when the gateway cannot be asked.
   */
  async confirm(transactionId?: string, valId?: string): Promise<PaymentOutcome> {
    if (!transactionId || !valId) return 'rejected';
    const payment = await this.gateway.validate(valId);
    if (!payment) return 'rejected';

    return this.dataSource.transaction(async (manager) => {
      const order = await lockOnlineOrder(manager, transactionId);
      if (!order || !paysFor(order, payment)) return 'rejected';
      return this.recordPayment(manager, order, payment, valId);
    });
  }

  /** Closes an order that was never paid, unless the gateway has a payment that nobody reported. */
  async settle(transactionId: string): Promise<void> {
    const valId = await this.gateway.findPayment(transactionId);
    const outcome = valId && (await this.confirm(transactionId, valId));
    if (outcome !== 'paid') await this.abandon(transactionId);
  }

  /** Cancels an unpaid order after the customer gave up or the payment failed. */
  async abandon(transactionId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const order = await lockOnlineOrder(manager, transactionId);
      if (order?.orderStatus !== 'pending' || order.paymentStatus !== 'pending') return;
      await this.orderStatus.release(manager, order.slug, 'cancelled');
    });
  }

  private async recordPayment(
    manager: EntityManager,
    order: Order,
    payment: ValidatedPayment,
    valId: string,
  ): Promise<PaymentOutcome> {
    // The browser and the gateway both report each payment.
    const known = await manager.findOneBy(Payment, { valId });
    if (known) return known.status === 'paid' ? 'paid' : 'late';

    const isLate = order.stockReleased || order.paymentStatus === 'success';
    await manager.insert(Payment, {
      orderSlug: order.slug,
      userSlug: order.userSlug,
      paymentMethod: order.paymentMethod,
      transactionId: order.transactionId,
      valId,
      amount: payment.amount,
      currency: payment.currency,
      status: isLate ? 'needs_review' : 'paid',
    });
    if (isLate) {
      this.logger.warn(`Order ${order.slug} was paid while closed or already paid. Check it for a refund.`);
      return 'late';
    }
    await manager.update(Order, { slug: order.slug }, { paymentStatus: 'success' });
    await manager.delete(CartItem, { userSlug: order.userSlug });
    return 'paid';
  }
}

function lockOnlineOrder(manager: EntityManager, transactionId: string): Promise<Order | null> {
  return manager.findOne(Order, {
    where: { transactionId, paymentMethod: 'ssl' },
    lock: { mode: 'pessimistic_write' },
  });
}

function paysFor(order: Order, payment: ValidatedPayment): boolean {
  return (
    SUCCESSFUL_STATUSES.includes(payment.status) &&
    payment.transactionId === order.transactionId &&
    payment.currency === 'BDT' &&
    toCents(payment.amount) === toCents(order.total)
  );
}
