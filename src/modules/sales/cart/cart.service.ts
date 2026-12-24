import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../../../common/decorators/current-user.decorator';
import type { DeletedResponse } from '../../../common/dto/deleted-response.dto';
import { assertSelfOrAdmin } from '../../../common/utils/ownership';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import { VISIBLE_PRODUCT } from '../../catalog/products/entities/product.entity';
import { ProductsService } from '../../catalog/products/products.service';
import { MAX_QUANTITY, type AddToCartDto, type CartProduct } from './dto/cart.dto';
import { CartItem } from './entities/cart-item.entity';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(CartItem) private readonly items: Repository<CartItem>,
    private readonly productsService: ProductsService,
  ) {}

  async findAll(userSlug: string): Promise<CartProduct[]> {
    const items = await this.items.find({
      where: { userSlug, product: VISIBLE_PRODUCT },
      relations: { product: true },
      order: { createdAt: 'ASC' },
    });
    return items.map(({ product, quantity, slug }) => ({ ...product, quantity, cartSlug: slug }));
  }

  /** Adds a product, or adds to its quantity when it is already in the cart. */
  async add(userSlug: string, { productSlug, quantity }: AddToCartDto): Promise<CartItem> {
    await this.productsService.assertVisible(productSlug);
    const row = { userSlug, productSlug };
    const inserted = await this.items
      .createQueryBuilder()
      .insert()
      .values({ ...row, quantity, slug: uniqueSlug('cart') })
      .orIgnore()
      .execute();
    if (!(inserted.raw as unknown[]).length) {
      await this.items
        .createQueryBuilder()
        .update()
        .set({ quantity: () => 'LEAST(quantity + :added, :most)' })
        .where(row)
        .setParameters({ added: quantity, most: MAX_QUANTITY })
        .execute();
    }
    return this.items.findOneByOrFail(row);
  }

  async updateQuantity(slug: string, quantity: number, user: AuthUser): Promise<CartItem> {
    const item = await this.items.findOneByOrFail({ slug });
    assertSelfOrAdmin(user, { slug: item.userSlug });
    return this.items.save({ ...item, quantity });
  }

  async remove(userSlug: string, productSlug: string): Promise<CartItem> {
    const item = await this.items.findOneByOrFail({ userSlug, productSlug });
    await this.items.delete({ slug: item.slug });
    return item;
  }

  async clear(userSlug: string): Promise<DeletedResponse> {
    const { affected } = await this.items.delete({ userSlug });
    return { deletedCount: affected ?? 0 };
  }
}
