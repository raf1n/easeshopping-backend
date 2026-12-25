import { Module } from '@nestjs/common';
import { DashboardModule } from './dashboard/dashboard.module';
import { HomeModule } from './home/home.module';
import { HealthController } from './health/health.controller';

@Module({
  imports: [HomeModule, DashboardModule],
  controllers: [HealthController],
})
export class SiteModule {}
