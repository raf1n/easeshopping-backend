import { ConfigService } from '@nestjs/config';
import type { Order } from '../orders/entities/order.entity';
import { SslCommerzGateway } from './sslcommerz.gateway';

const settings = {
  STORE_ID: 'store',
  STORE_PASSWORD: 'secret',
  SSLCOMMERZ_LIVE: false,
  API_URL: 'https://api.example.com',
};
const order = { total: 150.5, transactionId: 'tran_1', address: { city: 'Dhaka' } } as Order;
const customer = { name: 'Alice', email: 'a@example.com', phone: '123' };

describe('SslCommerzGateway', () => {
  const gateway = new SslCommerzGateway(new ConfigService(settings) as never);
  const fetchMock = jest.spyOn(globalThis, 'fetch');

  beforeEach(() => fetchMock.mockReset());
  afterAll(() => fetchMock.mockRestore());

  describe('createSession', () => {
    it('sends the order and returns the payment page', async () => {
      fetchMock.mockResolvedValueOnce(
        Response.json({ status: 'SUCCESS', GatewayPageURL: 'https://pay.example.com/1' }),
      );
      expect(await gateway.createSession(order, customer)).toEqual({ url: 'https://pay.example.com/1' });

      const [url, request] = fetchMock.mock.calls[0];
      expect(url).toBe('https://sandbox.sslcommerz.com/gwprocess/v4/api.php');
      expect(Object.fromEntries(request?.body as URLSearchParams)).toMatchObject({
        store_id: 'store',
        total_amount: '150.50',
        currency: 'BDT',
        tran_id: 'tran_1',
        success_url: 'https://api.example.com/orders/payment/success/tran_1',
        cus_email: 'a@example.com',
        cus_city: 'Dhaka',
      });
    });

    it.each([
      ['refuses', () => Promise.resolve(Response.json({ status: 'FAILED' }))],
      ['answers with an error', () => Promise.resolve(new Response('oops', { status: 500 }))],
      ['does not answer', () => Promise.reject(new DOMException('timed out', 'TimeoutError'))],
    ])('returns null when the gateway %s', async (_reason, reply) => {
      fetchMock.mockImplementationOnce(reply);
      expect(await gateway.createSession(order, customer)).toBeNull();
    });
  });

  describe('validate', () => {
    it('returns what the gateway knows about a payment', async () => {
      fetchMock.mockResolvedValueOnce(
        Response.json({ status: 'VALID', tran_id: 'tran_1', amount: '150.50', currency: 'BDT' }),
      );
      expect(await gateway.validate('val 1')).toEqual({
        status: 'VALID',
        transactionId: 'tran_1',
        amount: 150.5,
        currency: 'BDT',
      });
      const url = new URL(String(fetchMock.mock.calls[0][0]));
      expect(url.pathname).toBe('/validator/api/validationserverAPI.php');
      expect(url.searchParams.get('val_id')).toBe('val 1');
    });

    it('returns null when the payment cannot be checked', async () => {
      fetchMock.mockRejectedValueOnce(new Error('offline'));
      expect(await gateway.validate('val_1')).toBeNull();
    });
  });
});
