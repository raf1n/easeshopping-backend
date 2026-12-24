import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { removeOrFail, updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import { Blog } from '../blogs/entities/blog.entity';
import type { CreateBlogCategoryDto, UpdateBlogCategoryDto } from './dto/blog-category.dto';
import { BlogCategory } from './entities/blog-category.entity';

@Injectable()
export class BlogCategoriesService {
  constructor(@InjectRepository(BlogCategory) private readonly blogCategories: Repository<BlogCategory>) {}

  findAll(): Promise<BlogCategory[]> {
    return this.blogCategories.find({ order: { createdAt: 'ASC' } });
  }

  findActive(): Promise<BlogCategory[]> {
    return this.blogCategories.find({ where: { status: 'active' }, order: { createdAt: 'ASC' } });
  }

  findOne(slug: string): Promise<BlogCategory> {
    return this.blogCategories.findOneByOrFail({ slug });
  }

  create(dto: CreateBlogCategoryDto): Promise<BlogCategory> {
    return this.blogCategories.save({ ...dto, status: dto.status ?? 'active', slug: uniqueSlug(dto.name) });
  }

  /** Posts keep a copy of their category's name, so a new name is copied to them. */
  update(slug: string, dto: UpdateBlogCategoryDto): Promise<BlogCategory> {
    return this.blogCategories.manager.transaction(async (manager) => {
      if (dto.name) await manager.update(Blog, { categorySlug: slug }, { category: dto.name });
      return updateOrFail(manager.getRepository(BlogCategory), { slug }, dto);
    });
  }

  remove(slug: string): Promise<BlogCategory> {
    return removeOrFail(this.blogCategories, { slug });
  }
}
