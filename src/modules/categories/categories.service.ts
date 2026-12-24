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
    return this.categories.find({ where: { catStatus: 'active' }, order: { createdAt: 'ASC' } });
  }

  findForAdmin(query: ListQueryDto): Promise<Category[]> {
    const qb = this.categories.createQueryBuilder('category');
    applySearch(qb, 'category.catName', query.search);
    return applySort(qb, query).getMany();
  }

  findOne(catSlug: string): Promise<Category | null> {
    return this.categories.findOneBy({ catSlug });
  }

  create(dto: CreateCategoryDto): Promise<Category> {
    return this.categories.save({ ...dto, catSlug: uniqueSlug(dto.catName) });
  }

  async update(catSlug: string, dto: UpdateCategoryDto): Promise<Category> {
    const category = await this.categories.findOneByOrFail({ catSlug });
    return this.categories.save(this.categories.merge(category, dto));
  }

  async remove(catSlug: string): Promise<Category> {
    const category = await this.categories.findOneByOrFail({ catSlug });
    await this.categories.delete({ catSlug });
    return category;
  }
}
