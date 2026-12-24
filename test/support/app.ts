import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { AppModule } from '../../src/app.module';
import { configureApp, createAdapter } from '../../src/app.setup';

/** Starts the real app. `customise` can replace outside services with fakes. */
export async function createTestApp(
  customise: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) => builder,
): Promise<NestNodeApplication> {
  const builder = customise(Test.createTestingModule({ imports: [AppModule] }));
  const module = await builder.compile();
  const app = module.createNestApplication<NestNodeApplication>(createAdapter());
  configureApp(app);
  return app.init();
}
