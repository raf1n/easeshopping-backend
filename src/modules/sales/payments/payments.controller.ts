import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { Roles } from '../../../common/decorators/access.decorators';
import { DecidePaymentDto, PaymentPage, PaymentRecord, PaymentsQueryDto } from './dto/payment.dto';
import { PaymentsService } from './payments.service';

@Roles('admin')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  /** Online payments. The search looks in transaction IDs. */
  @Get()
  findAll(@Query() query: PaymentsQueryDto): Promise<PaymentPage> {
    return this.paymentsService.findAll(query);
  }

  /** Closes a payment that needed review. The refund itself is made in the SSLCommerz panel. */
  @Patch(':id')
  decide(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() { status }: DecidePaymentDto,
  ): Promise<PaymentRecord> {
    return this.paymentsService.decide(id, status);
  }
}
