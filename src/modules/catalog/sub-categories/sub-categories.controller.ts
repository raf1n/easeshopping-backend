import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Public, Roles } from '../../../common/decorators/access.decorators';
import { ListQueryDto } from '../../../common/dto/list-query.dto';
import { CreateSubCategoryDto, SubCategoryRow, UpdateSubCategoryDto } from './dto/sub-category.dto';
import { SubCategory } from './entities/sub-category.entity';
import { SubCategoriesService } from './sub-categories.service';

@Roles('admin')
@Controller('sub-categories')
export class SubCategoriesController {
  constructor(private readonly subCategoriesService: SubCategoriesService) {}

  @Public()
  @Get()
  findActive(): Promise<SubCategory[]> {
    return this.subCategoriesService.findActive();
  }

  @Get('admin')
  findForAdmin(@Query() query: ListQueryDto): Promise<SubCategoryRow[]> {
    return this.subCategoriesService.findForAdmin(query);
  }

  @Public()
  @Get(':slug')
  findOne(@Param('slug') slug: string): Promise<SubCategory> {
    return this.subCategoriesService.findOne(slug);
  }

  @Post()
  create(@Body() dto: CreateSubCategoryDto): Promise<SubCategory> {
    return this.subCategoriesService.create(dto);
  }

  @Patch(':slug')
  update(@Param('slug') slug: string, @Body() dto: UpdateSubCategoryDto): Promise<SubCategory> {
    return this.subCategoriesService.update(slug, dto);
  }

  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<SubCategory> {
    return this.subCategoriesService.remove(slug);
  }
}
