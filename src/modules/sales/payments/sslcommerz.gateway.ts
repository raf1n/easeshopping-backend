import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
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
  private readonly baseUrl: string;
  private readonly credentials: { store_id: string; store_passwd: string };

  constructor(private readonly config: ConfigService<Env, true>) {
    const isLive = config.get('SSLCOMMERZ_LIVE', { infer: true });
    this.baseUrl = `https://${isLive ? 'securepay' : 'sandbox'}.sslcommerz.com`;
    this.credentials = {
      store_id: config.get('STORE_ID', { infer: true }),
      store_passwd: config.get('STORE_PASSWORD', { infer: true }),
    };
  }

  /** Creates the page where the customer pays. */
  async createSession(order: Order, customer: PaymentCustomer): Promise<{ url: string } | null> {
    const answer = await this.request('create a payment page', '/gwprocess/v4/api.php', {
      method: 'POST',
      body: new URLSearchParams({ ...this.credentials, ...this.paymentFields(order, customer) }),
    });
    return answer?.status === 'SUCCESS' && answer.GatewayPageURL ? { url: answer.GatewayPageURL } : null;
  }

  /** Asks the gateway about a payment, because the browser that reports it cannot be trusted. */
  async validate(valId: string): Promise<ValidatedPayment | null> {
    const query = new URLSearchParams({ ...this.credentials, val_id: valId, v: '1', format: 'json' });
    const answer = await this.request(
      'validate a payment',
      `/validator/api/validationserverAPI.php?${query}`,
    );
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

  private async request(
    action: string,
    path: string,
    init: RequestInit = {},
  ): Promise<Record<string, string> | null> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return (await response.json()) as Record<string, string>;
    } catch (error) {
      // The address contains the store password, so only the error's type is logged.
      this.logger.warn(`Could not ${action}: ${(error as Error).name}`);
      return null;
    }
  }
}
