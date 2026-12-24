import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import type { DeletedResponse } from '../../common/dto/deleted-response.dto';
import { assertSelfOrAdmin } from '../../common/utils/ownership';
import { uniqueSlug } from '../../common/utils/unique-slug';
import { VISIBLE_PRODUCT } from '../products/entities/product.entity';
import { ProductsService } from '../products/products.service';
import type { AddToCartDto, CartProduct } from './dto/cart.dto';
import { CartItem } from './entities/cart-item.entity';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(CartItem) private readonly items: Repository<CartItem>,
    private readonly productsService: ProductsService,
  ) {}

  async findAll(user_slug: string): Promise<CartProduct[]> {
    const items = await this.items.find({
      where: { user_slug, product: VISIBLE_PRODUCT },
      relations: { product: true },
      order: { createdAt: 'ASC' },
    });
    return items.map(({ product, quantity, slug }) => ({ ...product, quantity, cart_slug: slug }));
  }

  /** Adds a product, or adds to its quantity when it is already in the cart. */
  async add(user_slug: string, { product_slug, quantity }: AddToCartDto): Promise<CartItem> {
    await this.productsService.assertVisible(product_slug);
    const row = { user_slug, product_slug };
    const inserted = await this.items
      .createQueryBuilder()
      .insert()
      .values({ ...row, quantity, slug: uniqueSlug('cart') })
      .orIgnore()
      .execute();
    if (!inserted.raw.length) await this.items.increment(row, 'quantity', quantity);
    return this.items.findOneByOrFail(row);
  }

  async updateQuantity(slug: string, quantity: number, user: AuthUser): Promise<CartItem> {
    const item = await this.items.findOneByOrFail({ slug });
    assertSelfOrAdmin(user, { slug: item.user_slug });
    return this.items.save({ ...item, quantity });
  }

  async remove(user_slug: string, product_slug: string): Promise<CartItem> {
    const item = await this.items.findOneByOrFail({ user_slug, product_slug });
    await this.items.delete({ slug: item.slug });
    return item;
  }

  async clear(user_slug: string): Promise<DeletedResponse> {
    const { affected } = await this.items.delete({ user_slug });
    return { deletedCount: affected ?? 0 };
  }
}
