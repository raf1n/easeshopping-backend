import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import type { Order } from '../orders/entities/order.entity';
import { GatewayUnavailableError, SslCommerzGateway } from './sslcommerz.gateway';

const network = jest.fn();
// Only the network is replaced, so that these tests run the real SSLCommerz package.
jest.mock('node-fetch', () => (url: string, request: object) => network(url, request));

const settings = {
  STORE_ID: 'store',
  STORE_PASSWORD: 'secret',
  SSLCOMMERZ_LIVE: false,
  API_URL: 'https://api.example.com',
};
const order = { total: 150.5, transactionId: 'tran_1', address: { city: 'Dhaka' } } as Order;
const customer = { name: 'Alice', email: 'a@example.com', phone: '123' };

const answer = (body: object) => Promise.resolve({ json: () => Promise.resolve(body) });
const noAnswer = () => new Promise(() => {});
const notJson = () =>
  Promise.resolve({ json: () => Promise.reject(new Error('invalid json at https://x?store_passwd=secret')) });

/** The fields of the multipart form that the package sent. */
function sentForm(): Record<string, string> {
  const [, { body }] = network.mock.calls[0];
  const parts = (body.getBuffer().toString() as string).matchAll(/name="(\w+)"\r\n\r\n(.*)\r\n/g);
  return Object.fromEntries([...parts].map(([, name, value]) => [name, value]));
}

describe('SslCommerzGateway', () => {
  const gateway = new SslCommerzGateway(new ConfigService(settings));
  const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();

  beforeEach(() => {
    network.mockReset();
    warn.mockClear();
  });
  afterEach(() => jest.useRealTimers());

  describe('createSession', () => {
    it('sends the order and returns the payment page', async () => {
      network.mockReturnValueOnce(answer({ status: 'SUCCESS', GatewayPageURL: 'https://pay.example.com/1' }));
      expect(await gateway.createSession(order, customer)).toEqual({ url: 'https://pay.example.com/1' });

      expect(network.mock.calls[0][0]).toBe('https://sandbox.sslcommerz.com/gwprocess/v4/api.php');
      expect(sentForm()).toMatchObject({
        store_id: 'store',
        store_passwd: 'secret',
        total_amount: '150.50',
        currency: 'BDT',
        tran_id: 'tran_1',
        success_url: 'https://api.example.com/orders/payment/success/tran_1',
        cus_email: 'a@example.com',
        cus_city: 'Dhaka',
      });
    });

    it('uses the real payment page only when it is live', async () => {
      const live = new SslCommerzGateway(new ConfigService({ ...settings, SSLCOMMERZ_LIVE: true }));
      network.mockReturnValueOnce(answer({}));
      await live.createSession(order, customer);
      expect(network.mock.calls[0][0]).toBe('https://securepay.sslcommerz.com/gwprocess/v4/api.php');
    });

    it('returns null when the gateway refuses', async () => {
      network.mockReturnValueOnce(answer({ status: 'FAILED' }));
      expect(await gateway.createSession(order, customer)).toBeNull();
    });

    it.each([
      ['cannot be reached', () => Promise.reject(new Error('offline'))],
      ['does not answer with JSON', notJson],
    ])('fails when the gateway %s', async (_reason, reply) => {
      network.mockImplementationOnce(reply);
      await expect(gateway.createSession(order, customer)).rejects.toThrow(GatewayUnavailableError);
    });

    it('stops waiting after ten seconds', async () => {
      jest.useFakeTimers();
      network.mockImplementationOnce(noAnswer);
      const session = expect(gateway.createSession(order, customer)).rejects.toThrow(GatewayUnavailableError);
      await jest.advanceTimersByTimeAsync(10_000);
      await session;
    });
  });

  describe('validate', () => {
    it('returns what the gateway knows about a payment', async () => {
      network.mockReturnValueOnce(
        answer({ status: 'VALID', tran_id: 'tran_1', amount: '150.50', currency: 'BDT' }),
      );
      expect(await gateway.validate('val_1')).toEqual({
        status: 'VALID',
        transactionId: 'tran_1',
        amount: 150.5,
        currency: 'BDT',
      });
    });

    it('does not let a validation ID change the rest of the request', async () => {
      network.mockReturnValueOnce(answer({}));
      await gateway.validate('v&store_id=other#');
      const url = new URL(network.mock.calls[0][0] as string);
      expect(url.pathname).toBe('/validator/api/validationserverAPI.php');
      expect(url.searchParams.get('val_id')).toBe('v&store_id=other#');
      expect(url.searchParams.getAll('store_id')).toEqual(['store']);
    });

    it('fails without logging the store password when a payment cannot be checked', async () => {
      network.mockImplementationOnce(notJson);
      await expect(gateway.validate('val_1')).rejects.toThrow(GatewayUnavailableError);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(warn.mock.calls)).not.toContain('secret');
    });

    it('sends a store password with special characters unchanged', async () => {
      const STORE_PASSWORD = 'a&b#c+d%';
      const strange = new SslCommerzGateway(new ConfigService({ ...settings, STORE_PASSWORD }));
      network.mockReturnValueOnce(answer({}));
      await strange.validate('val_1');
      const url = new URL(network.mock.calls[0][0] as string);
      expect(url.searchParams.get('store_passwd')).toBe(STORE_PASSWORD);
    });
  });

  describe('findPayment', () => {
    it('returns the reference of a successful payment', async () => {
      network.mockReturnValueOnce(
        answer({
          APIConnect: 'DONE',
          element: [
            { status: 'FAILED', val_id: '' },
            { status: 'VALIDATED', val_id: 'val_1' },
          ],
        }),
      );
      expect(await gateway.findPayment('tran_1')).toBe('val_1');
      const url = new URL(network.mock.calls[0][0] as string);
      expect(url.pathname).toBe('/validator/api/merchantTransIDvalidationAPI.php');
      expect(url.searchParams.get('tran_id')).toBe('tran_1');
    });

    it('returns null when nothing was paid', async () => {
      network.mockReturnValueOnce(answer({ APIConnect: 'DONE', no_of_trans_found: 0, element: [] }));
      expect(await gateway.findPayment('tran_1')).toBeNull();
    });

    it('fails when the gateway refuses to answer', async () => {
      network.mockReturnValueOnce(answer({ APIConnect: 'FAILED' }));
      await expect(gateway.findPayment('tran_1')).rejects.toThrow(GatewayUnavailableError);
    });
  });
});
