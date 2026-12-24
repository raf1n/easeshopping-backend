import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { uniqueSlug } from '../../common/utils/unique-slug';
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

  async update(slug: string, dto: UpdatePopularCategoryDto): Promise<PopularCategory> {
    const popularCategory = await this.popularCategories.findOneByOrFail({ slug });
    return this.popularCategories.save(this.popularCategories.merge(popularCategory, dto));
  }

  async remove(slug: string): Promise<PopularCategory> {
    const popularCategory = await this.popularCategories.findOneByOrFail({ slug });
    await this.popularCategories.delete({ slug });
    return popularCategory;
  }
}
