import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual, Repository, type SelectQueryBuilder } from 'typeorm';
import type { AuthUser } from '../../../common/decorators/current-user.decorator';
import type { ListQueryDto } from '../../../common/dto/list-query.dto';
import { applySearch, applySort, pageOf } from '../../../common/utils/list-query';
import { assertSelfOrAdmin } from '../../../common/utils/ownership';
import { toPublicSeller } from '../../accounts/users/dto/user-response.dto';
import { User } from '../../accounts/users/entities/user.entity';
import type { AdminOrdersQueryDto } from './dto/order-query.dto';
import {
  toOrderDetails,
  toOrderWithCustomer,
  type AdminOrders,
  type OrderDetails,
  type OrderWithCustomer,
  type SellerOrder,
  type SellerOrderDetails,
} from './dto/order-response.dto';
import { Order, type OrderStatus } from './entities/order.entity';
import { toCents } from './checkout/pricing';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async findForCustomer(userSlug: string, orderStatus?: OrderStatus | null): Promise<OrderDetails[]> {
    const orders = await this.orders.find({
      where: { userSlug, ...(orderStatus && { orderStatus }) },
      relations: { items: true },
      order: { createdAt: 'ASC' },
    });
    return orders.map(toOrderDetails);
  }

  async findOne(slug: string, user: AuthUser): Promise<OrderDetails> {
    const order = await this.orders.findOneOrFail({ where: { slug }, relations: { items: true } });
    assertSelfOrAdmin(user, { slug: order.userSlug });
    return toOrderDetails(order);
  }

  async findForAdmin(query: AdminOrdersQueryDto): Promise<AdminOrders> {
    const [allOrdersData, allOrdersCount] = await this.findPage(query);
    const [filteredOrdersData, filteredOrdersCount] = query.orderStatus
      ? await this.findPage(query, query.orderStatus)
      : [[], 0];
    return { allOrdersData, allOrdersCount, filteredOrdersData, filteredOrdersCount };
  }

  async findPlacedSince(date: Date, query: ListQueryDto): Promise<OrderWithCustomer[]> {
    const qb = this.ordersWithCustomers().where({ createdAt: MoreThanOrEqual(date) });
    applySearch(qb, 'order.slug', query.search);
    const orders = await applySort(qb, query, { fullName: 'userData.fullName' }).getMany();
    return orders.map(toOrderWithCustomer);
  }

  async findForSeller(sellerSlug: string, query: ListQueryDto): Promise<SellerOrder[]> {
    const qb = this.sellerOrders(sellerSlug);
    applySearch(qb, 'order.slug', query.search);
    const orders = await applySort(qb, query, { fullName: 'userData.fullName' }).getMany();
    return orders.map(toSellerOrder);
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

  private ordersWithCustomers(): SelectQueryBuilder<Order> {
    return this.orders
      .createQueryBuilder('order')
      .innerJoinAndSelect('order.userData', 'userData')
      .leftJoinAndSelect('order.items', 'item');
  }

  private async findPage(
    query: AdminOrdersQueryDto,
    orderStatus?: OrderStatus,
  ): Promise<[OrderWithCustomer[], number]> {
    const { skip, take } = pageOf(query);
    const qb = this.ordersWithCustomers();
    if (orderStatus) qb.where({ orderStatus });
    applySearch(qb, 'order.slug', query.search);
    applySort(qb, query, { fullName: 'userData.fullName' });
    const [orders, count] = await qb.skip(skip).take(take).getManyAndCount();
    return [orders.map(toOrderWithCustomer), count];
  }

  /** Orders that contain the seller's products, loaded with only those products. */
  private sellerOrders(sellerSlug: string): SelectQueryBuilder<Order> {
    return this.orders
      .createQueryBuilder('order')
      .innerJoinAndSelect('order.items', 'item', 'item.sellerSlug = :sellerSlug', { sellerSlug })
      .innerJoinAndSelect('order.userData', 'userData');
  }
}

function toSellerOrder(order: Order): SellerOrder {
  const cents = order.items.reduce((sum, item) => sum + toCents(item.unitPrice) * item.quantity, 0);
  const { subTotal, discount, couponSlug, transactionId, ...shown } = toOrderWithCustomer(order);
  return { ...shown, total: cents / 100 };
}
