import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Public, Roles } from '../../common/decorators/access.decorators';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { CreateMegaCategoryDto, MegaMenuColumn, UpdateMegaCategoryDto } from './dto/mega-category.dto';
import { MegaCategory } from './entities/mega-category.entity';
import { MegaMenuCategoriesService } from './mega-menu-categories.service';

@Roles('admin')
@Controller('mega-menu-categories')
export class MegaMenuCategoriesController {
  constructor(private readonly megaMenuCategoriesService: MegaMenuCategoriesService) {}

  @Get()
  findForAdmin(@Query() query: ListQueryDto): Promise<MegaCategory[]> {
    return this.megaMenuCategoriesService.findForAdmin(query);
  }

  @Public()
  @Get('header')
  findForHeader(): Promise<MegaMenuColumn[]> {
    return this.megaMenuCategoriesService.findForHeader();
  }

  @Public()
  @Get(':slug')
  findOne(@Param('slug') slug: string): Promise<MegaCategory | null> {
    return this.megaMenuCategoriesService.findOne(slug);
  }

  @Post()
  create(@Body() dto: CreateMegaCategoryDto): Promise<MegaCategory> {
    return this.megaMenuCategoriesService.create(dto);
  }

  @Patch(':slug')
  update(@Param('slug') slug: string, @Body() dto: UpdateMegaCategoryDto): Promise<MegaCategory> {
    return this.megaMenuCategoriesService.update(slug, dto);
  }

  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<MegaCategory> {
    return this.megaMenuCategoriesService.remove(slug);
  }
}
