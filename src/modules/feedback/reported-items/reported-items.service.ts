import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../../../common/decorators/current-user.decorator';
import type { PagedQueryDto } from '../../../common/dto/list-query.dto';
import type { Page } from '../../../common/dto/page.dto';
import { applySearch, applySort, findPage, mapPage } from '../../../common/utils/list-query';
import { assertSelfOrAdmin } from '../../../common/utils/ownership';
import { removeOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import { ProductsService } from '../../catalog/products/products.service';
import { toReviewerContact } from '../../accounts/users/dto/user-response.dto';
import type { CreateReportedItemDto, ReportedItemDetails } from './dto/reported-item.dto';
import { ReportedItem } from './entities/reported-item.entity';

@Injectable()
export class ReportedItemsService {
  constructor(
    @InjectRepository(ReportedItem) private readonly reports: Repository<ReportedItem>,
    private readonly productsService: ProductsService,
  ) {}

  async create(dto: CreateReportedItemDto, user: AuthUser): Promise<ReportedItem> {
    await this.productsService.assertVisible(dto.productSlug);
    return this.reports.save({ ...dto, userSlug: user.slug, slug: uniqueSlug('report') });
  }

  /** Every report, or the reports about one seller's products. */
  async findForManagement(query: PagedQueryDto, sellerSlug?: string): Promise<Page<ReportedItemDetails>> {
    const qb = this.reports
      .createQueryBuilder('report')
      .innerJoinAndSelect('report.reportedProducts', 'product')
      .innerJoinAndSelect('report.user', 'user');
    if (sellerSlug) qb.where('product.sellerSlug = :sellerSlug', { sellerSlug });
    applySearch(qb, 'user.fullName', query.search);
    applySort(qb, query, { fullName: 'user.fullName', productName: 'product.productName' });
    return mapPage(await findPage(qb, query), toDetails);
  }

  async findOne(slug: string, user: AuthUser): Promise<ReportedItemDetails> {
    const report = await this.reports.findOneOrFail({
      where: { slug },
      relations: { reportedProducts: true, user: true },
    });
    assertSelfOrAdmin(user, { slug: report.reportedProducts.sellerSlug });
    return toDetails(report);
  }

  remove(slug: string): Promise<ReportedItem> {
    return removeOrFail(this.reports, { slug });
  }
}

function toDetails({ reportedProducts, user, ...report }: ReportedItem): ReportedItemDetails {
  return { ...report, reportedProducts, user: toReviewerContact(user) };
}
