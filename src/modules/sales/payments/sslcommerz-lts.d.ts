/** The parts of the official SSLCommerz package that this app uses. It has no types of its own. */
declare module 'sslcommerz-lts' {
  export type GatewayAnswer = Record<string, string>;

  export interface TransactionReport {
    /** `DONE` when the gateway accepted the question. */
    APIConnect: string;
    element?: GatewayAnswer[];
  }

  export default class SSLCommerzPayment {
    constructor(storeId: string, storePassword: string, isLive?: boolean);

    init(payment: Record<string, string>): Promise<GatewayAnswer | Error>;

    transactionQueryByTransactionId(order: { tran_id: string }): Promise<TransactionReport | Error>;

    validate(payment: { val_id: string }): Promise<GatewayAnswer | Error>;
  }
}
