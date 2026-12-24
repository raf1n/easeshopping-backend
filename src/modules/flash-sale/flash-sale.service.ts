import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { ListQueryDto } from '../../common/dto/list-query.dto';
import { applySearch, applySort } from '../../common/utils/list-query';
import { uniqueSlug } from '../../common/utils/unique-slug';
import { VISIBLE_PRODUCT } from '../products/entities/product.entity';
import type { CreateFlashSaleDto, FlashSaleContentDto, UpdateFlashSaleDto } from './dto/flash-sale.dto';
import { FlashSale } from './entities/flash-sale.entity';

@Injectable()
export class FlashSaleService {
  constructor(@InjectRepository(FlashSale) private readonly flashSales: Repository<FlashSale>) {}

  /** Products on sale that customers can buy. */
  findActive(): Promise<FlashSale[]> {
    return this.flashSales.find({
      where: { status: 'active', productsData: VISIBLE_PRODUCT },
      relations: { productsData: true },
      order: { createdAt: 'ASC' },
    });
  }

  findForAdmin(query: ListQueryDto): Promise<FlashSale[]> {
    const qb = this.flashSales.createQueryBuilder('sale').innerJoinAndSelect('sale.productsData', 'product');
    applySearch(qb, 'product.productName', query.search);
    return applySort(qb, query, { productName: 'product.productName' }).getMany();
  }

  findContent(name: string): Promise<FlashSale | null> {
    return this.flashSales.findOneBy({ name });
  }

  async saveContent(dto: FlashSaleContentDto): Promise<FlashSale> {
    const content =
      (await this.findContent(dto.name)) ?? this.flashSales.create({ slug: uniqueSlug(dto.name) });
    return this.flashSales.save(this.flashSales.merge(content, dto));
  }

  create(dto: CreateFlashSaleDto): Promise<FlashSale> {
    return this.flashSales.save({ ...dto, status: dto.status ?? 'active', slug: uniqueSlug('flash sale') });
  }

  async update(slug: string, dto: UpdateFlashSaleDto): Promise<FlashSale> {
    const sale = await this.flashSales.findOneByOrFail({ slug });
    return this.flashSales.save(this.flashSales.merge(sale, dto));
  }

  async remove(slug: string): Promise<FlashSale> {
    const sale = await this.flashSales.findOneByOrFail({ slug });
    await this.flashSales.delete({ slug });
    return sale;
  }
}
