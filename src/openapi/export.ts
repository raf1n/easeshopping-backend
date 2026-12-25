import { writeFileSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { createAdapter } from '../app.setup';
import { buildOpenApi } from './openapi';

/** Writes openapi.json without connecting to the database. */
async function exportOpenApi() {
  const app = await NestFactory.create(AppModule, createAdapter(), { preview: true, logger: ['error'] });
  writeFileSync('openapi.json', `${JSON.stringify(buildOpenApi(app), null, 2)}\n`);
  await app.close();
}
void exportOpenApi();
