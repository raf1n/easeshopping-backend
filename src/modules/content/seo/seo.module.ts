import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Seo } from './entities/seo.entity';
import { SeoController } from './seo.controller';
import { SeoService } from './seo.service';

@Module({
  imports: [TypeOrmModule.forFeature([Seo])],
  controllers: [SeoController],
  providers: [SeoService],
})
export class SeoModule {}
