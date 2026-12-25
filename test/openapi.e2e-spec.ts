import { readFileSync } from 'node:fs';
import type { NestNodeApplication } from '@nestjs/platform-node';
import type { OpenAPIObject } from '@nestjs/swagger';
import { buildOpenApi } from '../src/openapi/openapi';
import { createTestApp } from './support/app';

/** The frontends generate their API clients from this file. `npm run openapi:export` writes it. */
const exported: OpenAPIObject = JSON.parse(readFileSync('openapi.json', 'utf8'));

const operationsOf = (document: OpenAPIObject) =>
  Object.entries(document.paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, operation]) => ({ name: `${method} ${path}`, operation })),
  );

describe('openapi.json', () => {
  let app: NestNodeApplication;
  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(() => app?.close());

  it('lists the same operations as the running app', () => {
    const summary = (document: OpenAPIObject) =>
      operationsOf(document)
        .map(({ name, operation }) => `${name} ${operation.operationId}`)
        .sort();
    expect(summary(exported)).toEqual(summary(buildOpenApi(app)));
  });

  it('describes the successful response of every operation', () => {
    const undescribed = operationsOf(exported).filter(({ operation }) => {
      const responses = Object.entries(operation.responses).filter(([status]) => status.startsWith('2'));
      return !responses.some(([, response]: [string, any]) =>
        Object.values(response.content ?? {}).some(({ schema }: any) => Object.keys(schema ?? {}).length > 0),
      );
    });
    expect(undescribed.map(({ name }) => name)).toEqual([]);
  });

  it('gives every operation its own id', () => {
    const ids = operationsOf(exported).map(({ operation }) => operation.operationId);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
