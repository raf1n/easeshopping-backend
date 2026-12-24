import { Body, Controller, Post } from '@nestjs/common';
import { ApiExtraModels } from '@nestjs/swagger';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { CheckoutService } from './checkout.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { PlaceOrderResponse } from './dto/order-response.dto';
import { Order } from './entities/order.entity';

@ApiExtraModels(Order)
@Controller('orders')
export class OrdersController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Post()
  placeOrder(@Body() dto: CreateOrderDto, @CurrentUser() user: AuthUser): Promise<PlaceOrderResponse> {
    return this.checkoutService.placeOrder(user, dto);
  }
}
