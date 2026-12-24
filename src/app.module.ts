import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { validateEnv } from './config/env';
import { dataSourceOptions } from './database/data-source';
import { AccountsModule } from './modules/accounts/accounts.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { ContentModule } from './modules/content/content.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { SalesModule } from './modules/sales/sales.module';
import { SellersModule } from './modules/sellers/sellers.module';
import { SiteModule } from './modules/site/site.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: process.env.NODE_ENV === 'test',
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => dataSourceOptions(config.getOrThrow('DATABASE_URL')),
    }),
    ScheduleModule.forRoot(),
    AccountsModule,
    CatalogModule,
    SalesModule,
    SellersModule,
    FeedbackModule,
    ContentModule,
    SiteModule,
  ],
})
export class AppModule {}
