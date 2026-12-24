import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { ListQueryDto } from '../../../common/dto/list-query.dto';
import { applySearch, applySort } from '../../../common/utils/list-query';
import { removeOrFail, updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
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

  findOne(catSlug: string): Promise<Category> {
    return this.categories.findOneByOrFail({ catSlug });
  }

  create(dto: CreateCategoryDto): Promise<Category> {
    return this.categories.save({ ...dto, catSlug: uniqueSlug(dto.catName) });
  }

  update(catSlug: string, dto: UpdateCategoryDto): Promise<Category> {
    return updateOrFail(this.categories, { catSlug }, dto);
  }

  remove(catSlug: string): Promise<Category> {
    return removeOrFail(this.categories, { catSlug });
  }
}
