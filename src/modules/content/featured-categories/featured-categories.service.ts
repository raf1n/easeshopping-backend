import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { removeOrFail, updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import type { CreateFeaturedCategoryDto, UpdateFeaturedCategoryDto } from './dto/featured-category.dto';
import { FeaturedCategory } from './entities/featured-category.entity';

@Injectable()
export class FeaturedCategoriesService {
  constructor(
    @InjectRepository(FeaturedCategory) private readonly featuredCategories: Repository<FeaturedCategory>,
  ) {}

  findAll(): Promise<FeaturedCategory[]> {
    return this.featuredCategories.find({ relations: { categoriesData: true }, order: { createdAt: 'ASC' } });
  }

  /** Leaves out categories that are hidden from the shop. */
  findVisible(): Promise<FeaturedCategory[]> {
    return this.featuredCategories.find({
      where: { categoriesData: { catStatus: 'active' } },
      relations: { categoriesData: true },
      order: { createdAt: 'ASC' },
    });
  }

  create(dto: CreateFeaturedCategoryDto): Promise<FeaturedCategory> {
    return this.featuredCategories.save({ ...dto, slug: uniqueSlug(dto.catName) });
  }

  update(slug: string, dto: UpdateFeaturedCategoryDto): Promise<FeaturedCategory> {
    return updateOrFail(this.featuredCategories, { slug }, dto);
  }

  remove(slug: string): Promise<FeaturedCategory> {
    return removeOrFail(this.featuredCategories, { slug });
  }
}
