import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { ListQueryDto } from '../../common/dto/list-query.dto';
import { applySearch, applySort } from '../../common/utils/list-query';
import { uniqueSlug } from '../../common/utils/unique-slug';
import type { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { Category } from './entities/category.entity';

@Injectable()
export class CategoriesService {
  constructor(@InjectRepository(Category) private readonly categories: Repository<Category>) {}

  findActive(): Promise<Category[]> {
    return this.categories.find({ where: { cat_status: 'active' }, order: { createdAt: 'ASC' } });
  }

  findForAdmin(query: ListQueryDto): Promise<Category[]> {
    const qb = this.categories.createQueryBuilder('category');
    applySearch(qb, 'category.cat_name', query.search);
    return applySort(qb, query).getMany();
  }

  findOne(cat_slug: string): Promise<Category | null> {
    return this.categories.findOneBy({ cat_slug });
  }

  create(dto: CreateCategoryDto): Promise<Category> {
    return this.categories.save({ ...dto, cat_slug: uniqueSlug(dto.cat_name) });
  }

  async update(cat_slug: string, dto: UpdateCategoryDto): Promise<Category> {
    const category = await this.categories.findOneByOrFail({ cat_slug });
    return this.categories.save(this.categories.merge(category, dto));
  }

  async remove(cat_slug: string): Promise<Category> {
    const category = await this.categories.findOneByOrFail({ cat_slug });
    await this.categories.delete({ cat_slug });
    return category;
  }
}
