import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { attachDatabasePool } from '@vercel/functions';
import type { Pool } from 'pg';
import { DataSource } from 'typeorm';
import { AppLogger } from './common/logging/app-logger';
import { AppModule } from './app.module';
import { configureApp, createAdapter } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create<NestNodeApplication>(AppModule, createAdapter(), {
    logger: new AppLogger(process.env.NODE_ENV === 'production'),
  });
  configureApp(app);
  // On Vercel, closes idle connections before the app is paused. Elsewhere it does nothing.
  const { master: pool } = app.get(DataSource).driver as unknown as { master: Pool };
  attachDatabasePool(pool);

  const port = app.get(ConfigService).getOrThrow<number>('PORT');
  await app.listen(port);
  new Logger('Bootstrap').log(`Listening on port ${port}`);
}
void bootstrap();
