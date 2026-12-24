import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Public, Roles } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { ListQueryDto } from '../../../common/dto/list-query.dto';
import { UpdateStatusDto } from '../../../common/dto/update-status.dto';
import { BlogCommentsService } from './blog-comments.service';
import { CreateBlogCommentDto, PublicBlogComment } from './dto/blog-comment.dto';
import { BlogComment } from './entities/blog-comment.entity';

@Controller('blog-comments')
export class BlogCommentsController {
  constructor(private readonly blogCommentsService: BlogCommentsService) {}

  @Post()
  create(@Body() dto: CreateBlogCommentDto, @CurrentUser() user: AuthUser): Promise<BlogComment> {
    return this.blogCommentsService.create(dto, user);
  }

  @Public()
  @Get('single-blog/:slug')
  findForBlog(@Param('slug') blogSlug: string): Promise<PublicBlogComment[]> {
    return this.blogCommentsService.findForBlog(blogSlug);
  }

  @Roles('admin')
  @Get()
  findForAdmin(@Query() query: ListQueryDto): Promise<BlogComment[]> {
    return this.blogCommentsService.findForAdmin(query);
  }

  @Roles('admin')
  @Patch('edit-status/:slug')
  updateStatus(@Param('slug') slug: string, @Body() { status }: UpdateStatusDto): Promise<BlogComment> {
    return this.blogCommentsService.updateStatus(slug, status);
  }

  @Roles('admin')
  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<BlogComment> {
    return this.blogCommentsService.remove(slug);
  }
}
