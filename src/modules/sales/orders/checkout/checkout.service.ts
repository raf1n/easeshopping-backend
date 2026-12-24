import { BadGatewayException, ConflictException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, type EntityManager } from 'typeorm';
import type { AuthUser } from '../../../../common/decorators/current-user.decorator';
import { uniqueSlug } from '../../../../common/utils/unique-slug';
import type { Env } from '../../../../config/env';
import { CouponsService } from '../../coupons/coupons.service';
import { Coupon } from '../../coupons/entities/coupon.entity';
import { Inventory } from '../../../catalog/inventories/entities/inventory.entity';
import { GatewayUnavailableError, SslCommerzGateway } from '../../payments/sslcommerz.gateway';
import { Product } from '../../../catalog/products/entities/product.entity';
import { ProductsService } from '../../../catalog/products/products.service';
import { User } from '../../../accounts/users/entities/user.entity';
import type { CreateOrderDto, OrderLineDto } from '../dto/create-order.dto';
import type { PlacedOrder } from '../dto/order-response.dto';
import { OrderItem } from '../entities/order-item.entity';
import { Order } from '../entities/order.entity';
import { OrderStatusService } from '../order-status.service';
import { priceOrder, toCents, unitPriceCents, type OrderPrice } from './pricing';

interface OrderedProduct {
  product: Product;
  quantity: number;
}

@Injectable()
export class CheckoutService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly config: ConfigService<Env, true>,
    private readonly productsService: ProductsService,
    private readonly couponsService: CouponsService,
    private readonly orderStatus: OrderStatusService,
    private readonly gateway: SslCommerzGateway,
  ) {}

  async placeOrder(user: AuthUser, dto: CreateOrderDto): Promise<PlacedOrder> {
    const order = await this.dataSource.transaction((manager) => this.saveOrder(manager, user, dto));
    const paymentUrl = order.paymentMethod === 'ssl' ? await this.startPayment(order, dto.userPhone) : null;
    return { order, paymentUrl };
  }

  /** Everything here is saved together, or not at all. */
  private async saveOrder(manager: EntityManager, user: AuthUser, dto: CreateOrderDto): Promise<Order> {
    const items = await this.reserveProducts(manager, dto.productList);
    const { coupon, price } = await this.applyPrices(manager, items, dto);

    const order = await manager.save(Order, {
      slug: uniqueSlug('order'),
      userSlug: user.slug,
      paymentMethod: dto.paymentMethod,
      transactionId: dto.paymentMethod === 'bKash' ? dto.transactionId : uniqueSlug('transaction'),
      address: dto.address,
      couponSlug: coupon?.slug,
      subTotal: price.subTotalCents / 100,
      discount: price.discountCents / 100,
      shippingCost: this.shippingCost,
      total: price.totalCents / 100,
    });
    await manager.insert(
      OrderItem,
      items.map(({ product, quantity }) => ({
        orderSlug: order.slug,
        productSlug: product.slug,
        sellerSlug: product.sellerSlug,
        quantity,
        unitPrice: unitPriceCents(pricesOf(product)) / 100,
        snapshot: product,
      })),
    );
    return order;
  }

  private async reserveProducts(manager: EntityManager, lines: OrderLineDto[]): Promise<OrderedProduct[]> {
    const quantities = new Map<string, number>();
    for (const { slug, quantity } of lines) quantities.set(slug, (quantities.get(slug) ?? 0) + quantity);

    const products = await this.productsService.lockForSale([...quantities.keys()], manager);
    if (products.length < quantities.size) {
      throw new ConflictException('A product in your cart is no longer available');
    }
    const items = products.map((product) => ({ product, quantity: quantities.get(product.slug) }));
    for (const { product, quantity } of items) {
      if (product.stock < quantity) {
        throw new ConflictException(`${product.productName} does not have enough stock`);
      }
      await manager.decrement(Product, { slug: product.slug }, 'stock', quantity);
      await manager.insert(Inventory, {
        slug: uniqueSlug('stock'),
        productSlug: product.slug,
        quantity,
        type: 'stockOut',
      });
    }
    return items;
  }

  private async applyPrices(
    manager: EntityManager,
    items: OrderedProduct[],
    dto: CreateOrderDto,
  ): Promise<{ coupon: Coupon | null; price: OrderPrice }> {
    const lines = items.map(({ product, quantity }) => ({ ...pricesOf(product), quantity }));
    const shippingCents = toCents(this.shippingCost);
    const { subTotalCents } = priceOrder(lines, null, shippingCents);

    const coupon = dto.couponCode
      ? await this.couponsService.findUsable(dto.couponCode, subTotalCents, manager)
      : null;
    if (coupon) await manager.increment(Coupon, { slug: coupon.slug }, 'applyQty', 1);

    const price = priceOrder(lines, coupon, shippingCents);
    const isAsShown = toCents(dto.subTotal) === subTotalCents && toCents(dto.total) === price.totalCents;
    if (!isAsShown) throw new ConflictException('The price has changed. Check your order and try again');
    return { coupon, price };
  }

  /**
   * Returns the address of the payment page, or cancels the order when there is none.
   * Runs after the order is saved, so that a slow gateway does not keep products locked.
   */
  private async startPayment(order: Order, phone?: string): Promise<string> {
    const customer = await this.dataSource.manager.findOneByOrFail(User, { slug: order.userSlug });
    try {
      const session = await this.gateway.createSession(order, {
        name: customer.fullName,
        email: customer.email,
        phone: phone || customer.phone || '',
      });
      if (session) return session.url;
    } catch (error) {
      if (!(error instanceof GatewayUnavailableError)) throw error;
    }

    await this.dataSource.transaction((manager) =>
      this.orderStatus.release(manager, order.slug, 'cancelled'),
    );
    throw new BadGatewayException('The payment page is not available. Try again later');
  }

  private get shippingCost(): number {
    return this.config.get('SHIPPING_FLAT_RATE', { infer: true });
  }
}

function pricesOf({ price, offerPrice }: Product) {
  return { priceCents: toCents(price), offerPriceCents: toCents(offerPrice ?? 0) };
}
