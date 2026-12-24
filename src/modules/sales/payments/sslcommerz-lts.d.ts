/** The parts of the official SSLCommerz package that this app uses. It has no types of its own. */
declare module 'sslcommerz-lts' {
  export type GatewayAnswer = Record<string, string>;

  export default class SSLCommerzPayment {
    constructor(storeId: string, storePassword: string, isLive?: boolean);

    init(payment: Record<string, string>): Promise<GatewayAnswer | Error>;

    validate(payment: { val_id: string }): Promise<GatewayAnswer | Error>;
  }
}
