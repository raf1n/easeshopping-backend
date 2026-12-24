import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, type EntityManager, type SelectQueryBuilder } from 'typeorm';
import type { AuthUser } from '../../../common/decorators/current-user.decorator';
import type { ListQueryDto } from '../../../common/dto/list-query.dto';
import { applySearch, applySort, escapeLike, pageOf } from '../../../common/utils/list-query';
import { assertSelfOrAdmin } from '../../../common/utils/ownership';
import { applyChanges, updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import { toPublicSeller } from '../../accounts/users/dto/user-response.dto';
import { User } from '../../accounts/users/entities/user.entity';
import type { ProductFilterDto } from './dto/product-query.dto';
import type {
  AdminProductTables,
  FilteredProducts,
  FilteredShopProducts,
  SellerProductTables,
  ShopProducts,
} from './dto/product-response.dto';
import { MAX_PRICE, type CreateProductDto, type UpdateProductDto } from './dto/product.dto';
import { Product, VISIBLE_PRODUCT } from './entities/product.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product) private readonly products: Repository<Product>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async findShopProducts(): Promise<ShopProducts> {
    const all = await this.products.find({ where: VISIBLE_PRODUCT, order: { createdAt: 'ASC' } });
    return {
      featuredProducts: all.filter((product) => product.isFeatured),
      topProducts: all.filter((product) => product.isTopProduct),
      popularProducts: all.filter((product) => product.isPopular),
      bestProducts: all.filter((product) => product.isBestProduct),
      newProducts: all.filter((product) => product.isNewArrival),
      allProductData: all,
    };
  }

  async filter(query: ProductFilterDto, sellerSlug?: string): Promise<FilteredProducts> {
    const qb = this.products.createQueryBuilder('product').where(VISIBLE_PRODUCT);
    if (sellerSlug) qb.andWhere({ sellerSlug });
    if (query.subCategory) qb.andWhere({ subCatSlug: query.subCategory });
    if (query.highlight) qb.andWhere({ [query.highlight]: true });
    applySearch(qb, 'product.productName', query.search);
    applySlugFilter(qb, 'catSlug', query.categories);
    applySlugFilter(qb, 'brandSlug', query.brands);
    // An offer price of zero means that there is no offer.
    qb.andWhere('COALESCE(NULLIF(product.offerPrice, 0), product.price) BETWEEN :min AND :max', {
      min: query.min ?? 0,
      max: query.max ?? MAX_PRICE,
    });
    qb.orderBy('product.createdAt', 'ASC');
    if (query.limit) {
      const { skip, take } = pageOf(query);
      qb.skip(skip).take(take);
    }
    const [filteredProducts, count] = await qb.getManyAndCount();
    return { filteredProducts, count };
  }

  async filterByShop(shopName: string, query: ProductFilterDto): Promise<FilteredShopProducts> {
    const seller = await this.users
      .createQueryBuilder('seller')
      .where({ role: 'seller', status: 'active' })
      .andWhere("seller.shop ->> 'shopName' = :shopName", { shopName })
      .getOne();
    if (!seller) return { sellerData: null, filteredProducts: [], count: 0 };
    return { sellerData: toPublicSeller(seller), ...(await this.filter(query, seller.slug)) };
  }

  findRelated(catSlug: string): Promise<Product[]> {
    return this.products.findBy({ catSlug, ...VISIBLE_PRODUCT });
  }

  /** Visitors see what is on sale. Admins and the product's seller can also open hidden products. */
  async findOne(slug: string, user?: AuthUser): Promise<Product> {
    const product = await this.products.findOneByOrFail({ slug });
    const isManager = user?.role === 'admin' || (user && user.slug === product.sellerSlug);
    if (!isManager && !isVisible(product)) throw new NotFoundException('Product not found');
    return product;
  }

  /** Fails with 404 when customers cannot buy the product. */
  async assertVisible(slug: string): Promise<void> {
    await this.products.findOneByOrFail({ slug, ...VISIBLE_PRODUCT });
  }

  /**
   * Finds the products that customers may buy, and locks them until the transaction ends.
   * Always locks in the same order, so that two checkouts cannot block each other.
   */
  lockForSale(slugs: string[], manager: EntityManager): Promise<Product[]> {
    return manager.find(Product, {
      where: { slug: In(slugs), ...VISIBLE_PRODUCT },
      order: { slug: 'ASC' },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Every product, or every product of one seller, whether customers can see it or not. */
  findForManagement(query: ListQueryDto, sellerSlug?: string): Promise<Product[]> {
    const qb = this.products.createQueryBuilder('product');
    if (sellerSlug) qb.where({ sellerSlug });
    applySearch(qb, 'product.productName', query.search);
    return applySort(qb, query).getMany();
  }

  async findAdminTables(query: ListQueryDto): Promise<AdminProductTables> {
    const products = await this.findForManagement(query);
    return {
      ...toProductTables(products),
      sellerProducts: products.filter((product) => product.addedBy === 'seller'),
    };
  }

  async findSellerTables(sellerSlug: string, query: ListQueryDto): Promise<SellerProductTables> {
    return toProductTables(await this.findForManagement(query, sellerSlug));
  }

  /** Finds a product that the user may change. */
  async findOwned(slug: string, user: AuthUser): Promise<Product> {
    const product = await this.products.findOneByOrFail({ slug });
    assertSelfOrAdmin(user, { slug: product.sellerSlug });
    return product;
  }

  /** Pass a transaction's manager to save the product as part of it. */
  async create(dto: CreateProductDto, user: AuthUser, manager = this.products.manager): Promise<Product> {
    assertPossibleOffer(dto);
    const slug = uniqueSlug(dto.productName);
    if (user.role === 'seller') {
      return manager.save(Product, {
        ...withoutAdminFields(dto),
        slug,
        sellerSlug: user.slug,
        addedBy: 'seller',
        approvalStatus: 'pending',
      });
    }
    const approvalStatus = dto.approvalStatus ?? 'approved';
    return manager.save(Product, { ...dto, addedBy: 'admin', approvalStatus, slug });
  }

  update(slug: string, dto: UpdateProductDto, user: AuthUser): Promise<Product> {
    return updateOrFail(this.products, { slug }, (product) => {
      assertSelfOrAdmin(user, { slug: product.sellerSlug });
      const changes = user.role === 'seller' ? withoutAdminFields(dto) : dto;
      assertPossibleOffer(applyChanges({ ...product }, changes));
      return changes;
    });
  }

  async remove(slug: string, user: AuthUser): Promise<Product> {
    const product = await this.findOwned(slug, user);
    await this.products.delete({ slug });
    return product;
  }
}

function isVisible(product: Product): boolean {
  return Object.entries(VISIBLE_PRODUCT).every(([field, value]) => product[field as keyof Product] === value);
}

function assertPossibleOffer({ price, offerPrice }: Pick<CreateProductDto, 'price' | 'offerPrice'>) {
  if (offerPrice > price) throw new BadRequestException('The offer price cannot be more than the price');
}

/** Case-insensitive match on any of the given parts of a slug. */
function applySlugFilter(
  qb: SelectQueryBuilder<Product>,
  column: 'catSlug' | 'brandSlug',
  parts: string[] = [],
) {
  if (!parts.length) return;
  qb.andWhere(`product.${column} ILIKE ANY(:${column})`, {
    [column]: parts.map((part) => `%${escapeLike(part)}%`),
  });
}

function toProductTables(products: Product[]): SellerProductTables {
  return {
    allProductData: products,
    stockOutProducts: products.filter((product) => product.stock === 0),
    sellerPendingProducts: products.filter(
      (product) => product.addedBy === 'seller' && product.approvalStatus === 'pending',
    ),
  };
}

/** Sellers cannot approve or promote their own products. */
function withoutAdminFields<T extends UpdateProductDto>(dto: T) {
  const { approvalStatus, isTopProduct, isNewArrival, isBestProduct, isFeatured, isPopular, ...allowed } =
    dto;
  return allowed;
}
