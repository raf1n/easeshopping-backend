import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, MoreThanOrEqual, Repository } from 'typeorm';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import type { ListQueryDto } from '../../common/dto/list-query.dto';
import { uniqueSlug } from '../../common/utils/unique-slug';
import { Product } from '../products/entities/product.entity';
import { ProductsService } from '../products/products.service';
import type { CreateInventoryDto } from './dto/create-inventory.dto';
import type { ProductStockHistory, ProductStockReport, StockTotal } from './dto/inventory-response.dto';
import { Inventory } from './entities/inventory.entity';

@Injectable()
export class InventoriesService {
  constructor(
    @InjectRepository(Inventory) private readonly inventories: Repository<Inventory>,
    private readonly productsService: ProductsService,
  ) {}

  async addStock(dto: CreateInventoryDto, user: AuthUser): Promise<Inventory> {
    await this.productsService.findOwned(dto.product_slug, user);
    return this.inventories.manager.transaction(async (manager) => {
      await manager.increment(Product, { slug: dto.product_slug }, 'stock', dto.quantity);
      return manager.save(Inventory, { ...dto, slug: uniqueSlug('stock') });
    });
  }

  /** Undoes a stock entry, unless its stock has already been sold. */
  async removeStock(slug: string, user: AuthUser): Promise<Inventory> {
    const entry = await this.inventories.findOneByOrFail({ slug });
    await this.productsService.findOwned(entry.product_slug, user);
    if (entry.type !== 'stockIn') throw new ConflictException('The record of a sale cannot be deleted');

    const { product_slug, quantity } = entry;
    await this.inventories.manager.transaction(async (manager) => {
      const deleted = await manager.delete(Inventory, { slug });
      if (!deleted.affected) throw new NotFoundException('Record not found');
      const inStock = { slug: product_slug, stock: MoreThanOrEqual(quantity) };
      const reduced = await manager.decrement(Product, inStock, 'stock', quantity);
      if (!reduced.affected) throw new ConflictException('Some of this stock is already sold');
    });
    return entry;
  }

  /** Products with their stock movements of the last month, totalled by type. */
  async findReport(query: ListQueryDto, sellerSlug?: string): Promise<ProductStockReport[]> {
    const products = await this.productsService.findForManagement(query, sellerSlug);
    const movements = await this.inventories.findBy({
      product_slug: In(products.map((product) => product.slug)),
      createdAt: MoreThanOrEqual(aMonthAgo()),
    });
    const byProduct = Map.groupBy(movements, (movement) => movement.product_slug);
    return products.map((product) => ({
      ...product,
      stockData: totalsByType(byProduct.get(product.slug) ?? []),
    }));
  }

  async findHistory(slug: string, user: AuthUser): Promise<ProductStockHistory> {
    const product = await this.productsService.findOwned(slug, user);
    const stockInData = await this.inventories.find({
      where: { product_slug: slug, type: 'stockIn' },
      order: { createdAt: 'ASC' },
    });
    return { ...product, stockInData };
  }
}

function totalsByType(movements: Inventory[]): StockTotal[] {
  const byType = Map.groupBy(movements, (movement) => movement.type);
  return [...byType].map(([type, entries]) => ({
    _id: type,
    totalCount: entries.reduce((total, entry) => total + entry.quantity, 0),
    all_data: entries,
  }));
}

function aMonthAgo(): Date {
  const date = new Date();
  date.setMonth(date.getMonth() - 1);
  return date;
}
