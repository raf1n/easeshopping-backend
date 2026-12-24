import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { Public, Roles } from '../../common/decorators/access.decorators';
import { MessageResponse } from '../../common/dto/message-response.dto';
import { CreatePopularCategoryDto, UpdatePopularCategoryDto } from './dto/popular-category.dto';
import { PopularCategory } from './entities/popular-category.entity';
import { PopularCategoriesService } from './popular-categories.service';

@Roles('admin')
@Controller('popular-categories')
export class PopularCategoriesController {
  constructor(private readonly popularCategoriesService: PopularCategoriesService) {}

  @Public()
  @Get()
  findAll(): Promise<PopularCategory[]> {
    return this.popularCategoriesService.findAll();
  }

  @Post()
  async create(@Body() dto: CreatePopularCategoryDto): Promise<MessageResponse> {
    await this.popularCategoriesService.create(dto);
    return { message: 'Success' };
  }

  @Patch(':slug')
  update(@Param('slug') slug: string, @Body() dto: UpdatePopularCategoryDto): Promise<PopularCategory> {
    return this.popularCategoriesService.update(slug, dto);
  }

  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<PopularCategory> {
    return this.popularCategoriesService.remove(slug);
  }
}
