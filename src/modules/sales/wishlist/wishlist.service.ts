import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { DeletedResponse } from '../../../common/dto/deleted-response.dto';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import { VISIBLE_PRODUCT } from '../../catalog/products/entities/product.entity';
import { ProductsService } from '../../catalog/products/products.service';
import type { WishlistProduct } from './dto/wishlist.dto';
import { WishlistItem } from './entities/wishlist-item.entity';

@Injectable()
export class WishlistService {
  constructor(
    @InjectRepository(WishlistItem) private readonly items: Repository<WishlistItem>,
    private readonly productsService: ProductsService,
  ) {}

  async findAll(userSlug: string): Promise<WishlistProduct[]> {
    const items = await this.items.find({
      where: { userSlug, product: VISIBLE_PRODUCT },
      relations: { product: true },
      order: { createdAt: 'ASC' },
    });
    return items.map(toWishlistProduct);
  }

  /** Adding a product twice returns the existing row. */
  async add(userSlug: string, productSlug: string): Promise<WishlistProduct> {
    await this.productsService.assertVisible(productSlug);
    await this.items
      .createQueryBuilder()
      .insert()
      .values({ userSlug, productSlug, wishlistSlug: uniqueSlug('wishlist') })
      .orIgnore()
      .execute();
    const item = await this.items.findOneOrFail({
      where: { userSlug, productSlug },
      relations: { product: true },
    });
    return toWishlistProduct(item);
  }

  async remove(userSlug: string, productSlug: string): Promise<WishlistItem> {
    const item = await this.items.findOneByOrFail({ userSlug, productSlug });
    await this.items.delete({ wishlistSlug: item.wishlistSlug });
    return item;
  }

  async clear(userSlug: string): Promise<DeletedResponse> {
    const { affected } = await this.items.delete({ userSlug });
    return { deletedCount: affected ?? 0 };
  }
}

function toWishlistProduct({ product, wishlistSlug, userSlug }: WishlistItem): WishlistProduct {
  return { ...product, wishlistSlug, userSlug };
}
