import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { OptionalAuth, Public, Roles } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { UpdateStatusDto } from '../../../common/dto/update-status.dto';
import { BlogsService } from './blogs.service';
import { BlogCategoryQueryDto, CreateBlogDto, PublicBlogs, UpdateBlogDto } from './dto/blog.dto';
import { Blog } from './entities/blog.entity';

@Roles('admin')
@Controller('blogs')
export class BlogsController {
  constructor(private readonly blogsService: BlogsService) {}

  @Public()
  @Get()
  findPublic(): Promise<PublicBlogs> {
    return this.blogsService.findPublic();
  }

  @Get('for-admin')
  findForAdmin(): Promise<Blog[]> {
    return this.blogsService.findForAdmin();
  }

  @Public()
  @Get('category')
  findByCategory(@Query() { category }: BlogCategoryQueryDto): Promise<Blog[]> {
    return this.blogsService.findByCategory(category);
  }

  /** Admins can also open inactive posts, to edit them. */
  @OptionalAuth()
  @Get(':slug')
  findOne(@Param('slug') slug: string, @CurrentUser() user?: AuthUser): Promise<Blog> {
    return user?.role === 'admin' ? this.blogsService.findOne(slug) : this.blogsService.findActive(slug);
  }

  @Post()
  create(@Body() dto: CreateBlogDto): Promise<Blog> {
    return this.blogsService.create(dto);
  }

  @Patch(':slug')
  update(@Param('slug') slug: string, @Body() dto: UpdateBlogDto): Promise<Blog> {
    return this.blogsService.update(slug, dto);
  }

  @Patch('edit-status/:slug')
  updateStatus(@Param('slug') slug: string, @Body() dto: UpdateStatusDto): Promise<Blog> {
    return this.blogsService.update(slug, dto);
  }

  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<Blog> {
    return this.blogsService.remove(slug);
  }
}
