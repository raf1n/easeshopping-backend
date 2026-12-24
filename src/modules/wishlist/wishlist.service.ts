import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { DeletedResponse } from '../../common/dto/deleted-response.dto';
import { uniqueSlug } from '../../common/utils/unique-slug';
import { VISIBLE_PRODUCT } from '../products/entities/product.entity';
import { ProductsService } from '../products/products.service';
import type { WishlistProduct } from './dto/wishlist.dto';
import { WishlistItem } from './entities/wishlist-item.entity';

@Injectable()
export class WishlistService {
  constructor(
    @InjectRepository(WishlistItem) private readonly items: Repository<WishlistItem>,
    private readonly productsService: ProductsService,
  ) {}

  async findAll(user_slug: string): Promise<WishlistProduct[]> {
    const items = await this.items.find({
      where: { user_slug, product: VISIBLE_PRODUCT },
      relations: { product: true },
      order: { createdAt: 'ASC' },
    });
    return items.map(toWishlistProduct);
  }

  /** Adding a product twice returns the existing row. */
  async add(user_slug: string, product_slug: string): Promise<WishlistProduct> {
    await this.productsService.assertVisible(product_slug);
    await this.items
      .createQueryBuilder()
      .insert()
      .values({ user_slug, product_slug, wishlist_slug: uniqueSlug('wishlist') })
      .orIgnore()
      .execute();
    const item = await this.items.findOneOrFail({
      where: { user_slug, product_slug },
      relations: { product: true },
    });
    return toWishlistProduct(item);
  }

  async remove(user_slug: string, product_slug: string): Promise<WishlistItem> {
    const item = await this.items.findOneByOrFail({ user_slug, product_slug });
    await this.items.delete({ wishlist_slug: item.wishlist_slug });
    return item;
  }

  async clear(user_slug: string): Promise<DeletedResponse> {
    const { affected } = await this.items.delete({ user_slug });
    return { deletedCount: affected ?? 0 };
  }
}

function toWishlistProduct({ product, wishlist_slug, user_slug }: WishlistItem): WishlistProduct {
  return { ...product, wishlist_slug, user_slug };
}
