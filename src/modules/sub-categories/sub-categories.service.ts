import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { ListQueryDto } from '../../common/dto/list-query.dto';
import { applySearch, applySort } from '../../common/utils/list-query';
import { uniqueSlug } from '../../common/utils/unique-slug';
import type { CreateSubCategoryDto, SubCategoryRow, UpdateSubCategoryDto } from './dto/sub-category.dto';
import { SubCategory } from './entities/sub-category.entity';

@Injectable()
export class SubCategoriesService {
  constructor(@InjectRepository(SubCategory) private readonly subCategories: Repository<SubCategory>) {}

  findActive(): Promise<SubCategory[]> {
    return this.subCategories.find({ where: { subcat_status: 'active' }, order: { createdAt: 'ASC' } });
  }

  async findForAdmin(query: ListQueryDto): Promise<SubCategoryRow[]> {
    const qb = this.subCategories
      .createQueryBuilder('subCategory')
      .innerJoinAndSelect('subCategory.category', 'category');
    applySearch(qb, 'subCategory.subcat_name', query.search);
    const rows = await applySort(qb, query, { cat_name: 'category.cat_name' }).getMany();
    return rows.map(({ id, slug, cat_slug, subcat_name, subcat_status, category }) => ({
      id,
      slug,
      cat_slug,
      subcat_name,
      subcat_status,
      cat_name: category.cat_name,
    }));
  }

  findOne(slug: string): Promise<SubCategory | null> {
    return this.subCategories.findOneBy({ slug });
  }

  create(dto: CreateSubCategoryDto): Promise<SubCategory> {
    return this.subCategories.save({ ...dto, slug: uniqueSlug(dto.subcat_name) });
  }

  async update(slug: string, dto: UpdateSubCategoryDto): Promise<SubCategory> {
    const subCategory = await this.subCategories.findOneByOrFail({ slug });
    return this.subCategories.save(this.subCategories.merge(subCategory, dto));
  }

  async remove(slug: string): Promise<SubCategory> {
    const subCategory = await this.subCategories.findOneByOrFail({ slug });
    await this.subCategories.delete({ slug });
    return subCategory;
  }
}
