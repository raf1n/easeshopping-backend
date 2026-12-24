import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { uniqueSlug } from '../../common/utils/unique-slug';
import type { CreateBlogDto, PublicBlogs, UpdateBlogDto } from './dto/blog.dto';
import { Blog } from './entities/blog.entity';

const LATEST_COUNT = 5;

@Injectable()
export class BlogsService {
  constructor(@InjectRepository(Blog) private readonly blogs: Repository<Blog>) {}

  async findPublic(): Promise<PublicBlogs> {
    const allBlogs = await this.blogs.find({ where: { status: 'active' }, order: { createdAt: 'DESC' } });
    return { allBlogs, latestBlogs: allBlogs.slice(0, LATEST_COUNT) };
  }

  findForAdmin(): Promise<Blog[]> {
    return this.blogs.find({ order: { createdAt: 'DESC' } });
  }

  findByCategory(category: string): Promise<Blog[]> {
    return this.blogs.find({ where: { category, status: 'active' }, order: { createdAt: 'DESC' } });
  }

  findOne(slug: string): Promise<Blog | null> {
    return this.blogs.findOneBy({ slug });
  }

  findActive(slug: string): Promise<Blog | null> {
    return this.blogs.findOneBy({ slug, status: 'active' });
  }

  create(dto: CreateBlogDto): Promise<Blog> {
    return this.blogs.save({ ...dto, status: dto.status ?? 'active', slug: uniqueSlug(dto.title) });
  }

  async update(slug: string, dto: UpdateBlogDto): Promise<Blog> {
    const blog = await this.blogs.findOneByOrFail({ slug });
    return this.blogs.save(this.blogs.merge(blog, dto));
  }

  async remove(slug: string): Promise<Blog> {
    const blog = await this.blogs.findOneByOrFail({ slug });
    await this.blogs.delete({ slug });
    return blog;
  }
}
