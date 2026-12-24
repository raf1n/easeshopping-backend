import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { Public, Roles } from '../../../common/decorators/access.decorators';
import { CreateFeaturedCategoryDto, UpdateFeaturedCategoryDto } from './dto/featured-category.dto';
import { FeaturedCategory } from './entities/featured-category.entity';
import { FeaturedCategoriesService } from './featured-categories.service';

@Roles('admin')
@Controller('featured-categories')
export class FeaturedCategoriesController {
  constructor(private readonly featuredCategoriesService: FeaturedCategoriesService) {}

  @Public()
  @Get()
  findAll(): Promise<FeaturedCategory[]> {
    return this.featuredCategoriesService.findAll();
  }

  @Post()
  create(@Body() dto: CreateFeaturedCategoryDto): Promise<FeaturedCategory> {
    return this.featuredCategoriesService.create(dto);
  }

  @Patch(':slug')
  update(@Param('slug') slug: string, @Body() dto: UpdateFeaturedCategoryDto): Promise<FeaturedCategory> {
    return this.featuredCategoriesService.update(slug, dto);
  }

  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<FeaturedCategory> {
    return this.featuredCategoriesService.remove(slug);
  }
}
