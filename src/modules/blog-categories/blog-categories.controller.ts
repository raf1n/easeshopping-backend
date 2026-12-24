import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { Public, Roles } from '../../common/decorators/access.decorators';
import { UpdateStatusDto } from '../../common/dto/update-status.dto';
import { BlogCategoriesService } from './blog-categories.service';
import { CreateBlogCategoryDto, UpdateBlogCategoryDto } from './dto/blog-category.dto';
import { BlogCategory } from './entities/blog-category.entity';

@Roles('admin')
@Controller('blogcategories')
export class BlogCategoriesController {
  constructor(private readonly blogCategoriesService: BlogCategoriesService) {}

  @Get()
  findAll(): Promise<BlogCategory[]> {
    return this.blogCategoriesService.findAll();
  }

  @Public()
  @Get('for-blog')
  findActive(): Promise<BlogCategory[]> {
    return this.blogCategoriesService.findActive();
  }

  @Get(':slug')
  findOne(@Param('slug') slug: string): Promise<BlogCategory | null> {
    return this.blogCategoriesService.findOne(slug);
  }

  @Post()
  create(@Body() dto: CreateBlogCategoryDto): Promise<BlogCategory> {
    return this.blogCategoriesService.create(dto);
  }

  @Patch(':slug')
  update(@Param('slug') slug: string, @Body() dto: UpdateBlogCategoryDto): Promise<BlogCategory> {
    return this.blogCategoriesService.update(slug, dto);
  }

  @Patch('edit-status/:slug')
  updateStatus(@Param('slug') slug: string, @Body() dto: UpdateStatusDto): Promise<BlogCategory> {
    return this.blogCategoriesService.update(slug, dto);
  }

  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<BlogCategory> {
    return this.blogCategoriesService.remove(slug);
  }
}
