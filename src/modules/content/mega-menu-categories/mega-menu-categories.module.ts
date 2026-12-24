import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SubCategory } from '../../catalog/sub-categories/entities/sub-category.entity';
import { MegaCategory } from './entities/mega-category.entity';
import { MegaMenuCategoriesController } from './mega-menu-categories.controller';
import { MegaMenuCategoriesService } from './mega-menu-categories.service';

@Module({
  imports: [TypeOrmModule.forFeature([SubCategory, MegaCategory])],
  controllers: [MegaMenuCategoriesController],
  providers: [MegaMenuCategoriesService],
})
export class MegaMenuCategoriesModule {}
