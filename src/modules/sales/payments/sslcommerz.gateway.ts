import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import SSLCommerzPayment, { type GatewayAnswer } from 'sslcommerz-lts';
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

const TIMEOUT_MS = 10_000;

/** Talks to the SSLCommerz payment gateway. Every method returns null when the gateway fails. */
@Injectable()
export class SslCommerzGateway {
  private readonly logger = new Logger(SslCommerzGateway.name);
  private readonly client: SSLCommerzPayment;

  constructor(private readonly config: ConfigService<Env, true>) {
    this.client = new SSLCommerzPayment(
      config.get('STORE_ID', { infer: true }),
      config.get('STORE_PASSWORD', { infer: true }),
      config.get('SSLCOMMERZ_LIVE', { infer: true }),
    );
  }

  /** Creates the page where the customer pays. */
  async createSession(order: Order, customer: PaymentCustomer): Promise<{ url: string } | null> {
    const request = this.client.init(this.paymentFields(order, customer));
    const answer = await this.answerOf(request, 'create a payment page');
    return answer?.status === 'SUCCESS' && answer.GatewayPageURL ? { url: answer.GatewayPageURL } : null;
  }

  /** Asks the gateway about a payment, because the browser that reports it cannot be trusted. */
  async validate(valId: string): Promise<ValidatedPayment | null> {
    // The package puts the ID in an address as it is, so it is encoded here.
    const request = this.client.validate({ val_id: encodeURIComponent(valId) });
    const answer = await this.answerOf(request, 'validate a payment');
    if (!answer?.status) return null;
    return {
      status: answer.status,
      transactionId: answer.tran_id,
      amount: Number(answer.amount),
      currency: answer.currency,
    };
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
  private async answerOf(
    request: Promise<GatewayAnswer | Error>,
    action: string,
  ): Promise<GatewayAnswer | null> {
    let timer: NodeJS.Timeout;
    const timeout = new Promise<Error>((resolve) => {
      timer = setTimeout(() => resolve(new DOMException('No answer', 'TimeoutError')), TIMEOUT_MS);
    });
    const answer = await Promise.race([request, timeout]);
    clearTimeout(timer);
    if (!(answer instanceof Error)) return answer;

    // The message can contain the store password, so only the error's type is logged.
    this.logger.warn(`Could not ${action}: ${answer.name}`);
    return null;
  }
}
