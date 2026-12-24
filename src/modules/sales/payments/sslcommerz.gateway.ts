import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import SSLCommerzPayment, { type GatewayAnswer, type TransactionReport } from 'sslcommerz-lts';
import type { Env } from '../../../config/env';
import type { Order } from '../orders/entities/order.entity';

export interface PaymentCustomer {
  name: string;
  email: string;
  phone: string;
}

export interface ValidatedPayment {
  status: string;
  transactionId: string;
  amount: number;
  currency: string;
}

/** `VALIDATED` means that this payment was already checked before. */
export const SUCCESSFUL_STATUSES = ['VALID', 'VALIDATED'];

const TIMEOUT_MS = 10_000;

/** The gateway could not be asked, so nobody knows yet whether the customer paid. */
export class GatewayUnavailableError extends ServiceUnavailableException {
  constructor() {
    super('The payment gateway does not answer');
  }
}

/** Talks to the SSLCommerz payment gateway. */
@Injectable()
export class SslCommerzGateway {
  private readonly logger = new Logger(SslCommerzGateway.name);
  private readonly payments: SSLCommerzPayment;
  private readonly reports: SSLCommerzPayment;

  constructor(private readonly config: ConfigService<Env, true>) {
    const storeId = config.get('STORE_ID', { infer: true });
    const password = config.get('STORE_PASSWORD', { infer: true });
    const isLive = config.get('SSLCOMMERZ_LIVE', { infer: true });
    this.payments = new SSLCommerzPayment(storeId, password, isLive);
    // For its other requests, the package puts every value in the address as it is. They are encoded here.
    this.reports = new SSLCommerzPayment(encodeURIComponent(storeId), encodeURIComponent(password), isLive);
  }

  /** Creates the page where the customer pays. Returns null when the gateway refuses. */
  async createSession(order: Order, customer: PaymentCustomer): Promise<{ url: string } | null> {
    const request = this.payments.init(this.paymentFields(order, customer));
    const answer = await this.answerOf<GatewayAnswer>(request, 'create a payment page');
    return answer.status === 'SUCCESS' && answer.GatewayPageURL ? { url: answer.GatewayPageURL } : null;
  }

  /**
   * Asks the gateway about a payment, because the browser that reports it cannot be trusted.
   * Returns null when the gateway does not know the payment.
   */
  async validate(valId: string): Promise<ValidatedPayment | null> {
    const request = this.reports.validate({ val_id: encodeURIComponent(valId) });
    const answer = await this.answerOf<GatewayAnswer>(request, 'validate a payment');
    if (!answer.status) return null;
    return {
      status: answer.status,
      transactionId: answer.tran_id,
      amount: Number(answer.amount),
      currency: answer.currency,
    };
  }

  /** Returns the reference (`val_id`) of a successful payment for an order, or null when there is none. */
  async findPayment(transactionId: string): Promise<string | null> {
    const request = this.reports.transactionQueryByTransactionId({
      tran_id: encodeURIComponent(transactionId),
    });
    const answer = await this.answerOf<TransactionReport>(request, 'look up an order');
    if (answer.APIConnect !== 'DONE') {
      this.logger.warn(`Could not look up an order: ${answer.APIConnect}`);
      throw new GatewayUnavailableError();
    }
    const payment = answer.element?.find(({ status }) => SUCCESSFUL_STATUSES.includes(status));
    return payment?.val_id ?? null;
  }

  private paymentFields({ transactionId, total, address }: Order, customer: PaymentCustomer) {
    const callbackUrl = `${this.config.get('API_URL', { infer: true })}/orders/payment`;
    const { address: street = '', city = '', state = '' } = address;
    return {
      total_amount: total.toFixed(2),
      currency: 'BDT',
      tran_id: transactionId,
      success_url: `${callbackUrl}/success/${transactionId}`,
      fail_url: `${callbackUrl}/fail/${transactionId}`,
      cancel_url: `${callbackUrl}/cancel/${transactionId}`,
      ipn_url: `${callbackUrl}/ipn`,
      shipping_method: 'NO',
      product_name: 'Order Payment',
      product_category: 'Ecommerce',
      product_profile: 'general',
      cus_name: customer.name,
      cus_email: customer.email,
      cus_phone: customer.phone,
      cus_add1: street,
      cus_city: city,
      cus_state: state,
      cus_country: 'Bangladesh',
    };
  }

  /** The package has no time limit, and returns its errors instead of throwing them. */
  private async answerOf<T>(request: Promise<T | Error>, action: string): Promise<T> {
    let timer: NodeJS.Timeout;
    const timeout = new Promise<Error>((resolve) => {
      timer = setTimeout(() => resolve(new Error('No answer in time')), TIMEOUT_MS);
    });
    const answer = await Promise.race([request, timeout]);
    clearTimeout(timer);
    if (!(answer instanceof Error)) return answer;

    // The message can contain the store password, so only the error's type is logged.
    this.logger.warn(`Could not ${action}: ${answer.name}`);
    throw new GatewayUnavailableError();
  }
}
