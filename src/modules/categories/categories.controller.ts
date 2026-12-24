import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Public, Roles } from '../../common/decorators/access.decorators';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { MessageResponse } from '../../common/dto/message-response.dto';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { Category } from './entities/category.entity';
import { CategoriesService } from './categories.service';

@Roles('admin')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Public()
  @Get()
  findActive(): Promise<Category[]> {
    return this.categoriesService.findActive();
  }

  @Get('admin')
  findForAdmin(@Query() query: ListQueryDto): Promise<Category[]> {
    return this.categoriesService.findForAdmin(query);
  }

  @Public()
  @Get(':slug')
  findOne(@Param('slug') slug: string): Promise<Category | null> {
    return this.categoriesService.findOne(slug);
  }

  @Post()
  async create(@Body() dto: CreateCategoryDto): Promise<MessageResponse> {
    await this.categoriesService.create(dto);
    return { message: 'Success' };
  }

  @Patch(':slug')
  update(@Param('slug') slug: string, @Body() dto: UpdateCategoryDto): Promise<Category> {
    return this.categoriesService.update(slug, dto);
  }

  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<Category> {
    return this.categoriesService.remove(slug);
  }
}
