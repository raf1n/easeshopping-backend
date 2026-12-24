import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { Page } from '../../../common/dto/page.dto';
import type { Status } from '../../../common/status';
import { applySearch, applySort, findPage } from '../../../common/utils/list-query';
import { removeOrFail, updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import type { BlogsQueryDto, CreateBlogDto, UpdateBlogDto } from './dto/blog.dto';
import { Blog } from './entities/blog.entity';

@Injectable()
export class BlogsService {
  constructor(@InjectRepository(Blog) private readonly blogs: Repository<Blog>) {}

  /** Every post, or only those with one status. */
  findPage(query: BlogsQueryDto, status?: Status): Promise<Page<Blog>> {
    const qb = this.blogs.createQueryBuilder('blog').leftJoinAndSelect('blog.blogCategory', 'blogCategory');
    if (status) qb.andWhere({ status });
    if (query.categorySlug) qb.andWhere({ categorySlug: query.categorySlug });
    if (query.isShowHomepage) qb.andWhere({ isShowHomepage: true });
    applySearch(qb, 'blog.title', query.search);
    return findPage(applySort(qb, query, { categoryName: 'blogCategory.name' }), query);
  }

  /** Fails with 404 when the post does not exist, or has another status than asked for. */
  findOne(slug: string, status?: Status): Promise<Blog> {
    return this.blogs.findOneOrFail({
      where: { slug, ...(status && { status }) },
      relations: { blogCategory: true },
    });
  }

  create(dto: CreateBlogDto): Promise<Blog> {
    return this.blogs.save({ ...dto, slug: uniqueSlug(dto.title) });
  }

  update(slug: string, dto: UpdateBlogDto): Promise<Blog> {
    return updateOrFail(this.blogs, { slug }, dto);
  }

  remove(slug: string): Promise<Blog> {
    return removeOrFail(this.blogs, { slug });
  }
}
