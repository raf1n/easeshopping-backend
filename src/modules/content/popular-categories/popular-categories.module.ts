import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PopularCategory } from './entities/popular-category.entity';
import { PopularCategoriesController } from './popular-categories.controller';
import { PopularCategoriesService } from './popular-categories.service';

@Module({
  imports: [TypeOrmModule.forFeature([PopularCategory])],
  controllers: [PopularCategoriesController],
  providers: [PopularCategoriesService],
  exports: [PopularCategoriesService],
})
export class PopularCategoriesModule {}
