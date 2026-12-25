import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { ListQueryDto } from '../../../common/dto/list-query.dto';
import { applySearch, applySort } from '../../../common/utils/list-query';
import { removeOrFail, updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import type { CreateSubCategoryDto, SubCategoryRow, UpdateSubCategoryDto } from './dto/sub-category.dto';
import { SubCategory } from './entities/sub-category.entity';

@Injectable()
export class SubCategoriesService {
  constructor(@InjectRepository(SubCategory) private readonly subCategories: Repository<SubCategory>) {}

  findActive(): Promise<SubCategory[]> {
    return this.subCategories.find({ where: { subcatStatus: 'active' }, order: { createdAt: 'ASC' } });
  }

  async findForAdmin(query: ListQueryDto): Promise<SubCategoryRow[]> {
    const qb = this.subCategories
      .createQueryBuilder('subCategory')
      .innerJoinAndSelect('subCategory.category', 'category');
    applySearch(qb, 'subCategory.subcatName', query.search);
    const rows = await applySort(qb, query, { catName: 'category.catName' }).getMany();
    return rows.map(({ id, slug, catSlug, subcatName, subcatStatus, category }) => ({
      id,
      slug,
      catSlug,
      subcatName,
      subcatStatus,
      catName: category.catName,
    }));
  }

  findOne(slug: string): Promise<SubCategory> {
    return this.subCategories.findOneByOrFail({ slug });
  }

  create(dto: CreateSubCategoryDto): Promise<SubCategory> {
    return this.subCategories.save({ ...dto, slug: uniqueSlug(dto.subcatName) });
  }

  update(slug: string, dto: UpdateSubCategoryDto): Promise<SubCategory> {
    return updateOrFail(this.subCategories, { slug }, dto);
  }

  remove(slug: string): Promise<SubCategory> {
    return removeOrFail(this.subCategories, { slug });
  }
}
