import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import type { ListQueryDto } from '../../../common/dto/list-query.dto';
import { applySearch, applySort } from '../../../common/utils/list-query';
import { removeOrFail, updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import { SubCategory } from '../../catalog/sub-categories/entities/sub-category.entity';
import type { CreateMegaCategoryDto, MegaMenuColumn, UpdateMegaCategoryDto } from './dto/mega-category.dto';
import { MegaCategory } from './entities/mega-category.entity';

/** The storefront's menu has room for three columns. */
const HEADER_COLUMNS = 3;

@Injectable()
export class MegaMenuCategoriesService {
  constructor(
    @InjectRepository(MegaCategory) private readonly megaCategories: Repository<MegaCategory>,
    @InjectRepository(SubCategory) private readonly subCategories: Repository<SubCategory>,
  ) {}

  async findForHeader(): Promise<MegaMenuColumn[]> {
    const columns = await this.megaCategories.find({
      where: { status: 'active', categoriesData: { catStatus: 'active' } },
      relations: { categoriesData: true },
      order: { serial: 'ASC' },
      take: HEADER_COLUMNS,
    });
    const slugs = columns.flatMap(({ subCatList }) => subCatList.map((choice) => choice.value));
    const found = await this.subCategories.findBy({ slug: In(slugs), subcatStatus: 'active' });
    const bySlug = new Map(found.map((subCategory) => [subCategory.slug, subCategory]));
    return columns.map(({ categoriesData, subCatList }) => ({
      categoriesData,
      subCatList: subCatList.map((choice) => bySlug.get(choice.value)).filter(Boolean),
    }));
  }

  findForAdmin(query: ListQueryDto): Promise<MegaCategory[]> {
    const qb = this.megaCategories
      .createQueryBuilder('mega')
      .innerJoinAndSelect('mega.categoriesData', 'category');
    applySearch(qb, 'mega.catName', query.search);
    return applySort(qb, query).getMany();
  }

  findOne(slug: string): Promise<MegaCategory> {
    return this.megaCategories.findOneByOrFail({ slug });
  }

  create(dto: CreateMegaCategoryDto): Promise<MegaCategory> {
    return this.megaCategories.save({ ...dto, slug: uniqueSlug(`mega ${dto.catName}`) });
  }

  update(slug: string, dto: UpdateMegaCategoryDto): Promise<MegaCategory> {
    return updateOrFail(this.megaCategories, { slug }, dto);
  }

  remove(slug: string): Promise<MegaCategory> {
    return removeOrFail(this.megaCategories, { slug });
  }
}
