import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpAdapterHost } from '@nestjs/core';
import { NodeAdapter, type NestNodeApplication } from '@nestjs/platform-node';
import { SwaggerModule } from '@nestjs/swagger';
import { DatabaseErrorFilter } from './common/filters/database-error.filter';
import type { Env } from './config/env';
import { buildOpenApi } from './openapi/openapi';

export const createAdapter = () =>
  new NodeAdapter({
    maxParamLength: 255,
    trustProxy: (_address, hop) => hop < Number(process.env.TRUSTED_PROXIES ?? 0),
  });

/** Settings shared by the running app and the tests. */
export function configureApp(app: NestNodeApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new DatabaseErrorFilter(app.get(HttpAdapterHost).httpAdapter));
  app.enableCors({
    origin: config.get('CORS_ORIGINS', { infer: true }),
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type,Authorization',
  });
  app.enableShutdownHooks();

  if (config.get('NODE_ENV', { infer: true }) !== 'production') {
    SwaggerModule.setup('docs', app, () => buildOpenApi(app), { jsonDocumentUrl: 'docs-json' });
  }
}
