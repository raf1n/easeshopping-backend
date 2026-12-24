import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository, type SelectQueryBuilder } from 'typeorm';
import type { AuthUser } from '../../../common/decorators/current-user.decorator';
import type { Page } from '../../../common/dto/page.dto';
import { applySearch, applySort, findPage, mapPage } from '../../../common/utils/list-query';
import { assertSelfOrAdmin } from '../../../common/utils/ownership';
import { toPublicSeller } from '../../accounts/users/dto/user-response.dto';
import { User } from '../../accounts/users/entities/user.entity';
import type { CustomerOrdersQueryDto, OrdersQueryDto } from './dto/order-query.dto';
import {
  toOrderDetails,
  toOrderWithCustomer,
  type OrderDetails,
  type OrderWithCustomer,
  type SellerOrder,
  type SellerOrderDetails,
} from './dto/order-response.dto';
import { Order } from './entities/order.entity';
import { toCents } from './checkout/pricing';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async findForCustomer({ userSlug, ...query }: CustomerOrdersQueryDto): Promise<Page<OrderDetails>> {
    const qb = this.orders.createQueryBuilder('order').leftJoinAndSelect('order.items', 'item');
    qb.where({ userSlug });
    return mapPage(await findOrders(qb, query), toOrderDetails);
  }

  async findOne(slug: string, user: AuthUser): Promise<OrderDetails> {
    const order = await this.orders.findOneOrFail({ where: { slug }, relations: { items: true } });
    assertSelfOrAdmin(user, { slug: order.userSlug });
    return toOrderDetails(order);
  }

  /** All orders, or those placed since a moment. */
  async findForAdmin(query: OrdersQueryDto, since?: Date): Promise<Page<OrderWithCustomer>> {
    const qb = this.orders
      .createQueryBuilder('order')
      .innerJoinAndSelect('order.userData', 'userData')
      .leftJoinAndSelect('order.items', 'item');
    if (since) qb.where({ createdAt: MoreThanOrEqual(since) });
    return mapPage(await findOrders(qb, query), toOrderWithCustomer);
  }

  async findForSeller(sellerSlug: string, query: OrdersQueryDto): Promise<Page<SellerOrder>> {
    return mapPage(await findOrders(this.sellerOrders(sellerSlug), query), toSellerOrder);
  }

  async findOneForSeller(sellerSlug: string, orderSlug: string): Promise<SellerOrderDetails> {
    const order = await this.sellerOrders(sellerSlug).where({ slug: orderSlug }).getOneOrFail();
    const seller = await this.users.findOneByOrFail({ slug: sellerSlug });
    return { ...toSellerOrder(order), sellerData: toPublicSeller(seller) };
  }

  async remove(slug: string): Promise<Order> {
    const order = await this.orders.findOneByOrFail({ slug });
    if (!order.stockReleased) {
      throw new ConflictException('Only declined and cancelled orders can be deleted');
    }
    await this.orders.delete({ slug });
    return order;
  }

  /** Orders that contain the seller's products, loaded with only those products. */
  private sellerOrders(sellerSlug: string): SelectQueryBuilder<Order> {
    return this.orders
      .createQueryBuilder('order')
      .innerJoinAndSelect('order.items', 'item', 'item.sellerSlug = :sellerSlug', { sellerSlug })
      .innerJoinAndSelect('order.userData', 'userData');
  }
}

function findOrders(qb: SelectQueryBuilder<Order>, query: OrdersQueryDto): Promise<Page<Order>> {
  const { orderStatus, paymentMethod, search } = query;
  if (orderStatus) qb.andWhere({ orderStatus });
  if (paymentMethod) qb.andWhere({ paymentMethod });
  applySearch(qb, 'order.slug', search);
  return findPage(applySort(qb, query, { fullName: 'userData.fullName' }), query);
}

function toSellerOrder(order: Order): SellerOrder {
  const cents = order.items.reduce((sum, item) => sum + toCents(item.unitPrice) * item.quantity, 0);
  const { subTotal, discount, couponSlug, transactionId, ...shown } = toOrderWithCustomer(order);
  return { ...shown, total: cents / 100 };
}
