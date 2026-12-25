import type { NestNodeApplication } from '@nestjs/platform-node';
import { setImmediate } from 'node:timers/promises';
import { Body, Controller, Logger, Post } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Public } from '../src/common/decorators/access.decorators';
import { currentRequestId } from '../src/common/logging/request-context';
import { validateEnv } from '../src/config/env';
import { createTestApp } from './support/app';
import { validEnv } from './support/valid-env';

@Public()
@Controller('echo')
class EchoController {
  @Post()
  async echo(@Body() body: object) {
    await setImmediate();
    return { body, id: currentRequestId() };
  }
}

describe('platform', () => {
  let app: NestNodeApplication;

  beforeAll(async () => {
    app = await createTestApp([EchoController]);
    await app.listen(0);
  });
  afterAll(() => app?.close());

  it('answers a health check on NodeAdapter', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
    expect(app.getHttpAdapter().constructor.name).toBe('NodeAdapter');
  });

  it('is not healthy while the database cannot be reached', async () => {
    const query = jest
      .spyOn(app.get(DataSource), 'query')
      .mockRejectedValueOnce(new Error('connection refused'));
    const res = await app.inject({ method: 'GET', url: '/health' });
    query.mockRestore();
    expect(res.statusCode).toBe(503);
    expect(res.body).not.toContain('refused');
  });

  it('sends security headers with every answer', async () => {
    for (const url of ['/health', '/nothing-here']) {
      const { headers } = await app.inject({ method: 'GET', url });
      expect(headers).toMatchObject({ 'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN' });
    }
  });

  it('logs each request once, under an ID that the visitor also gets, without personal details', async () => {
    const log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    const res = await app.inject({ method: 'GET', url: '/users/a%40example.com?email=b@example.com' });
    const lines = log.mock.calls.map(([line]) => line);
    log.mockRestore();
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
    expect(lines).toEqual([expect.stringMatching(/^GET \/users\/:email 401 \d+ms$/)]);
  });

  it('keeps the ID of a request that has a body, also when several arrive together', async () => {
    const url = `${await app.getUrl()}/echo`;
    const headers = { 'content-type': 'application/json' };
    const answers = await Promise.all(
      Array.from({ length: 5 }, () => fetch(url, { method: 'POST', headers, body: '{"a":1}' })),
    );
    for (const answer of answers) {
      expect(await answer.json()).toEqual({ body: { a: 1 }, id: answer.headers.get('x-request-id') });
    }
  });

  it('allows only configured origins', async () => {
    const from = (origin: string) => app.inject({ method: 'GET', url: '/health', headers: { origin } });
    expect((await from('http://localhost:3000')).headers['access-control-allow-origin']).toBe(
      'http://localhost:3000',
    );
    expect((await from('https://evil.example')).headers['access-control-allow-origin']).toBeUndefined();
  });

  it('refuses to start without a JWT secret', () => {
    expect(() => validateEnv({ ...validEnv, JWT_SECRET_KEY: '' })).toThrow(/JWT_SECRET_KEY/);
  });

  it('accepts addresses that end with a slash', () => {
    const env = validateEnv({
      ...validEnv,
      API_URL: 'https://api.example.com/',
      FRONTEND_URL: 'https://shop.example.com/',
      CORS_ORIGINS: 'https://shop.example.com/, https://admin.example.com',
    });
    expect(env).toMatchObject({
      API_URL: 'https://api.example.com',
      FRONTEND_URL: 'https://shop.example.com',
      CORS_ORIGINS: ['https://shop.example.com', 'https://admin.example.com'],
    });
  });

  it('documents every route with a unique operationId', async () => {
    const doc = (await app.inject({ method: 'GET', url: '/docs-json' })).json();
    expect(doc.paths['/health'].get).toBeDefined();
    const ids = Object.values<Record<string, { operationId: string }>>(doc.paths).flatMap((path) =>
      Object.values(path).map((operation) => operation.operationId),
    );
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('health_check');
  });
});
