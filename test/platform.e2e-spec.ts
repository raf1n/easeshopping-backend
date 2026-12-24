import type { NestNodeApplication } from '@nestjs/platform-node';
import { validateEnv } from '../src/config/env';
import { createTestApp } from './support/app';
import { validEnv } from './support/valid-env';

describe('platform', () => {
  let app: NestNodeApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(() => app?.close());

  it('answers a health check on NodeAdapter', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
    expect(app.getHttpAdapter().constructor.name).toBe('NodeAdapter');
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
