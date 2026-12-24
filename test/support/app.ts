import type { Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { AppModule } from '../../src/app.module';
import { configureApp, createAdapter } from '../../src/app.setup';
import { IdentityVerifier } from '../../src/modules/auth/identity-verifier';
import { SslCommerzGateway } from '../../src/modules/payments/sslcommerz.gateway';
import { FakeIdentityVerifier, FakeSslCommerzGateway } from './fakes';

/** Starts the real app, with outside services replaced by fakes. */
export async function createTestApp(controllers: Type[] = []): Promise<NestNodeApplication> {
  const module = await Test.createTestingModule({ imports: [AppModule], controllers })
    .overrideProvider(IdentityVerifier)
    .useClass(FakeIdentityVerifier)
    .overrideProvider(SslCommerzGateway)
    .useClass(FakeSslCommerzGateway)
    .compile();
  const app = module.createNestApplication<NestNodeApplication>(createAdapter());
  configureApp(app);
  return app.init();
}
