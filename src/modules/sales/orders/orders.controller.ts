import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Roles } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { assertSelfOrAdmin } from '../../../common/utils/ownership';
import { CheckoutService } from './checkout/checkout.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CustomerOrdersQueryDto, OrdersQueryDto, SellerOrderQueryDto } from './dto/order-query.dto';
import {
  AdminOrderPage,
  CustomerOrderPage,
  OrderDetails,
  PlacedOrder,
  SellerOrderDetails,
  SellerOrderPage,
} from './dto/order-response.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { Order } from './entities/order.entity';
import { OrderStatusService } from './order-status.service';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(
    private readonly checkoutService: CheckoutService,
    private readonly ordersService: OrdersService,
    private readonly orderStatus: OrderStatusService,
  ) {}

  @Post()
  placeOrder(@Body() dto: CreateOrderDto, @CurrentUser() user: AuthUser): Promise<PlacedOrder> {
    return this.checkoutService.placeOrder(user, dto);
  }

  @Get()
  findForCustomer(
    @Query() query: CustomerOrdersQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<CustomerOrderPage> {
    assertSelfOrAdmin(user, { slug: query.userSlug });
    return this.ordersService.findForCustomer(query);
  }

  @Roles('admin')
  @Get('admin')
  findForAdmin(@Query() query: OrdersQueryDto): Promise<AdminOrderPage> {
    return this.ordersService.findForAdmin(query);
  }

  @Roles('seller', 'admin')
  @Get('seller_slug/:slug')
  findForSeller(
    @Param('slug') slug: string,
    @Query() query: OrdersQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<SellerOrderPage> {
    assertSelfOrAdmin(user, { slug });
    return this.ordersService.findForSeller(slug, query);
  }

  @Roles('seller', 'admin')
  @Get('seller_order')
  findOneForSeller(
    @Query() { sellerSlug, orderSlug }: SellerOrderQueryDto,
    @CurrentUser() user: AuthUser,
  ): Promise<SellerOrderDetails> {
    assertSelfOrAdmin(user, { slug: sellerSlug });
    return this.ordersService.findOneForSeller(sellerSlug, orderSlug);
  }

  @Get(':slug')
  findOne(@Param('slug') slug: string, @CurrentUser() user: AuthUser): Promise<OrderDetails> {
    return this.ordersService.findOne(slug, user);
  }

  @Roles('admin')
  @Patch(':slug')
  updateStatus(@Param('slug') slug: string, @Body() dto: UpdateOrderDto): Promise<Order> {
    return this.orderStatus.update(slug, dto);
  }

  @Roles('admin')
  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<Order> {
    return this.ordersService.remove(slug);
  }
}
