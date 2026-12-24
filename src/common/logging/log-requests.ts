import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Logger } from '@nestjs/common';
import { runAsRequest } from './request-context';

const logger = new Logger('Request');

/** Middleware that gives each request an ID, and logs how it was answered. */
export function logRequests(request: IncomingMessage, response: ServerResponse, next: () => void): void {
  const id = randomUUID();
  const startedAt = performance.now();
  const { method, url } = request;
  response.setHeader('X-Request-Id', id);
  response.once('finish', () => {
    const duration = Math.round(performance.now() - startedAt);
    runAsRequest(id, () =>
      logger.log(`${method} ${withoutPersonalData(url)} ${response.statusCode} ${duration}ms`),
    );
  });
  runAsRequest(id, next);
}

/** Leaves out the query, and email addresses in the path. */
function withoutPersonalData(url: string): string {
  return url.split('?')[0].replace(/[^/]*(@|%40)[^/]*/gi, ':email');
}
