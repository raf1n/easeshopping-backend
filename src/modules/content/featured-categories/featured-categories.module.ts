import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FeaturedCategory } from './entities/featured-category.entity';
import { FeaturedCategoriesController } from './featured-categories.controller';
import { FeaturedCategoriesService } from './featured-categories.service';

@Module({
  imports: [TypeOrmModule.forFeature([FeaturedCategory])],
  controllers: [FeaturedCategoriesController],
  providers: [FeaturedCategoriesService],
  exports: [FeaturedCategoriesService],
})
export class FeaturedCategoriesModule {}
