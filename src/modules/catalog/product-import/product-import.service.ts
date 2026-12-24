import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import csv from 'csvtojson';
import { DataSource, type EntityManager } from 'typeorm';
import type { AuthUser } from '../../../common/decorators/current-user.decorator';
import { toHttpError } from '../../../common/filters/database-error.filter';
import { CreateProductDto } from '../products/dto/product.dto';
import { Product } from '../products/entities/product.entity';
import { ProductsService } from '../products/products.service';

type CsvRow = Record<string, string | undefined>;

const HIGHLIGHT_COLUMN = 'Highlight (Top/ New/ Best/ Popular/ Featured)';

@Injectable()
export class ProductImportService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly productsService: ProductsService,
  ) {}

  /** Imports every product in the file, or none of them when a row is wrong. */
  async importProducts(file: Buffer, user: AuthUser): Promise<Product[]> {
    const rows = (await csv().fromString(file.toString('utf8'))) as CsvRow[];
    if (!rows.length) throw new BadRequestException('The file has no products');

    return this.dataSource.transaction(async (manager) => {
      const saved: Product[] = [];
      for (const [index, row] of rows.entries()) {
        // The header is row 1.
        saved.push(await this.importRow(row, index + 2, user, manager));
      }
      return saved;
    });
  }

  private async importRow(row: CsvRow, number: number, user: AuthUser, manager: EntityManager) {
    const dto = plainToInstance(CreateProductDto, toProduct(row));
    const errors = await validate(dto);
    if (errors.length) {
      const reasons = errors.flatMap((error) => Object.values(error.constraints ?? {}));
      throw new BadRequestException(`row ${number}: ${reasons.join(', ')}`);
    }
    try {
      return await this.productsService.create(dto, user, manager);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw new BadRequestException(`row ${number}: ${error.message}`);
      }
      if (!(toHttpError(error) instanceof ConflictException)) throw error;
      throw new BadRequestException(`row ${number}: the category, subcategory or brand does not exist`);
    }
  }
}

function toProduct(row: CsvRow) {
  const highlight = row[HIGHLIGHT_COLUMN];
  return {
    productName: row.productName,
    catSlug: row.catSlug,
    subCatSlug: row.subCatSlug,
    brandSlug: row.brandSlug,
    price: toNumber(row.price),
    offerPrice: toNumber(row.offerPrice),
    stock: toNumber(row.stock),
    weight: toNumber(row.weight),
    description: row.description,
    status: row.status || undefined,
    imageURL: (row.imageURL ?? '')
      .split(',')
      .map((url) => url.trim())
      .filter(Boolean),
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    isTopProduct: highlight === 'Top',
    isNewArrival: highlight === 'New',
    isBestProduct: highlight === 'Best',
    isPopular: highlight === 'Popular',
    isFeatured: highlight === 'Featured',
  };
}

function toNumber(value?: string): number | undefined {
  return value ? Number(value) : undefined;
}
