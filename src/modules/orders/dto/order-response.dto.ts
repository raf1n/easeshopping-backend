import { ApiProperty, getSchemaPath } from '@nestjs/swagger';
import { MessageResponse } from '../../../common/dto/message-response.dto';
import { Order } from '../entities/order.entity';

export class PlaceOrderResponse extends MessageResponse {
  /** The order, or the address of the payment page. Missing when the payment page failed. */
  @ApiProperty({ required: false, oneOf: [{ $ref: getSchemaPath(Order) }, { type: 'string' }] })
  data?: Order | string;
}
