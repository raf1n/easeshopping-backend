import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../../../common/decorators/current-user.decorator';
import type { PagedQueryDto } from '../../../common/dto/list-query.dto';
import type { Page } from '../../../common/dto/page.dto';
import type { Status } from '../../../common/status';
import { applySearch, applySort, findPage, mapPage } from '../../../common/utils/list-query';
import { removeOrFail, updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import { BlogsService } from '../blogs/blogs.service';
import {
  toPublicBlogComment,
  type CreateBlogCommentDto,
  type PublicBlogComment,
} from './dto/blog-comment.dto';
import { BlogComment } from './entities/blog-comment.entity';

@Injectable()
export class BlogCommentsService {
  constructor(
    @InjectRepository(BlogComment) private readonly comments: Repository<BlogComment>,
    private readonly blogsService: BlogsService,
  ) {}

  async create(dto: CreateBlogCommentDto, user: AuthUser): Promise<BlogComment> {
    await this.blogsService.findOne(dto.blogSlug, 'active');
    return this.comments.save({
      ...dto,
      userSlug: user.slug,
      email: user.email,
      slug: uniqueSlug('comment'),
    });
  }

  async findForBlog(blogSlug: string, query: PagedQueryDto): Promise<Page<PublicBlogComment>> {
    const qb = this.comments.createQueryBuilder('comment').where({ blogSlug, status: 'active' });
    return mapPage(await findPage(applySort(qb, query), query), toPublicBlogComment);
  }

  findForAdmin(query: PagedQueryDto): Promise<Page<BlogComment>> {
    const qb = this.comments.createQueryBuilder('comment');
    applySearch(qb, 'comment.comment', query.search);
    return findPage(applySort(qb, query), query);
  }

  updateStatus(slug: string, status: Status): Promise<BlogComment> {
    return updateOrFail(this.comments, { slug }, { status });
  }

  remove(slug: string): Promise<BlogComment> {
    return removeOrFail(this.comments, { slug });
  }
}
