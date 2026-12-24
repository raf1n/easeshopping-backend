import { PasswordHasher } from '@nestjs/authentication';
import type { Type } from '@nestjs/common';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';
import { configureApp, createAdapter } from '../../src/app.setup';
import { MailService } from '../../src/modules/mail/mail.service';
import { SslCommerzGateway } from '../../src/modules/sales/payments/sslcommerz.gateway';
import { FakeMailService, FakeSslCommerzGateway } from './fakes';
import { fastHasher } from './passwords';

/** Starts the real app, with outside services replaced by fakes. */
export async function createTestApp(controllers: Type[] = []): Promise<NestNodeApplication> {
  const module = await Test.createTestingModule({ imports: [AppModule], controllers })
    .overrideProvider(MailService)
    .useClass(FakeMailService)
    .overrideProvider(SslCommerzGateway)
    .useClass(FakeSslCommerzGateway)
    .overrideProvider(PasswordHasher)
    .useValue(fastHasher)
    .compile();
  const app = module.createNestApplication<NestNodeApplication>(createAdapter());
  configureApp(app);
  return app.init();
}
