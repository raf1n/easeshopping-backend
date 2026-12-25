import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { validateEnv, type Env } from './config/env';
import { appDataSourceOptions } from './database/data-source';
import { AccountsModule } from './modules/accounts/accounts.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { ContentModule } from './modules/content/content.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { SalesModule } from './modules/sales/sales.module';
import { SellersModule } from './modules/sellers/sellers.module';
import { SiteModule } from './modules/site/site.module';
import { UploadsModule } from './modules/uploads/uploads.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: process.env.NODE_ENV === 'test',
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        appDataSourceOptions(
          config.get('DATABASE_URL', { infer: true }),
          config.get('DATABASE_POOL_SIZE', { infer: true }),
        ),
    }),
    ScheduleModule.forRoot(),
    AccountsModule,
    CatalogModule,
    SalesModule,
    SellersModule,
    FeedbackModule,
    ContentModule,
    SiteModule,
    UploadsModule,
  ],
})
export class AppModule {}
