import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { removeOrFail, updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import type { CreatePopularCategoryDto, UpdatePopularCategoryDto } from './dto/popular-category.dto';
import { PopularCategory } from './entities/popular-category.entity';

@Injectable()
export class PopularCategoriesService {
  constructor(
    @InjectRepository(PopularCategory) private readonly popularCategories: Repository<PopularCategory>,
  ) {}

  findAll(): Promise<PopularCategory[]> {
    return this.popularCategories.find({ relations: { categoriesData: true }, order: { createdAt: 'ASC' } });
  }

  /** Leaves out categories that are hidden from the shop. */
  findVisible(): Promise<PopularCategory[]> {
    return this.popularCategories.find({
      where: { categoriesData: { catStatus: 'active' } },
      relations: { categoriesData: true },
      order: { createdAt: 'ASC' },
    });
  }

  create(dto: CreatePopularCategoryDto): Promise<PopularCategory> {
    return this.popularCategories.save({ ...dto, slug: uniqueSlug('popular') });
  }

  update(slug: string, dto: UpdatePopularCategoryDto): Promise<PopularCategory> {
    return updateOrFail(this.popularCategories, { slug }, dto);
  }

  remove(slug: string): Promise<PopularCategory> {
    return removeOrFail(this.popularCategories, { slug });
  }
}
