import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import type { ListQueryDto } from '../../common/dto/list-query.dto';
import { applySearch, applySort } from '../../common/utils/list-query';
import { uniqueSlug } from '../../common/utils/unique-slug';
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
    if (!(await this.blogsService.findActive(dto.blogSlug))) throw new NotFoundException('Blog not found');
    return this.comments.save({
      ...dto,
      userSlug: user.slug,
      email: user.email,
      slug: uniqueSlug('comment'),
    });
  }

  async findForBlog(blogSlug: string): Promise<PublicBlogComment[]> {
    const comments = await this.comments.find({
      where: { blogSlug, status: 'active' },
      order: { createdAt: 'DESC' },
    });
    return comments.map(toPublicBlogComment);
  }

  findForAdmin(query: ListQueryDto): Promise<BlogComment[]> {
    const qb = this.comments.createQueryBuilder('comment');
    applySearch(qb, 'comment.comment', query.search);
    return applySort(qb, query).getMany();
  }

  async updateStatus(slug: string, status: string): Promise<BlogComment> {
    const comment = await this.comments.findOneByOrFail({ slug });
    return this.comments.save({ ...comment, status });
  }

  async remove(slug: string): Promise<BlogComment> {
    const comment = await this.comments.findOneByOrFail({ slug });
    await this.comments.delete({ slug });
    return comment;
  }
}
