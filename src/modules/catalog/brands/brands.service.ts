import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { ListQueryDto } from '../../../common/dto/list-query.dto';
import { applySearch, applySort } from '../../../common/utils/list-query';
import { removeOrFail, updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import type { CreateBrandDto, UpdateBrandDto } from './dto/brand.dto';
import { Brand } from './entities/brand.entity';

@Injectable()
export class BrandsService {
  constructor(@InjectRepository(Brand) private readonly brands: Repository<Brand>) {}

  findActive(): Promise<Brand[]> {
    return this.brands.find({ where: { status: 'active' }, order: { createdAt: 'ASC' } });
  }

  findForAdmin(query: ListQueryDto): Promise<Brand[]> {
    const qb = this.brands.createQueryBuilder('brand');
    applySearch(qb, 'brand.name', query.search);
    return applySort(qb, query).getMany();
  }

  findOne(slug: string): Promise<Brand> {
    return this.brands.findOneByOrFail({ slug });
  }

  create(dto: CreateBrandDto): Promise<Brand> {
    return this.brands.save({ ...dto, slug: uniqueSlug(dto.name) });
  }

  update(slug: string, dto: UpdateBrandDto): Promise<Brand> {
    return updateOrFail(this.brands, { slug }, dto);
  }

  remove(slug: string): Promise<Brand> {
    return removeOrFail(this.brands, { slug });
  }
}
