import { Body, Controller, HttpCode, Param, Post, Redirect } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiExcludeController } from '@nestjs/swagger';
import { Public } from '../../../../common/decorators/access.decorators';
import { MessageResponse } from '../../../../common/dto/message-response.dto';
import type { Env } from '../../../../config/env';
import { GatewayUnavailableError } from '../../payments/sslcommerz.gateway';
import { PaymentCallbackDto } from '../dto/payment-callback.dto';
import { PaymentCallbackService } from './payment-callback.service';

/** SSLCommerz sends the customer's browser here, and separately reports each payment to `ipn`. */
@Public()
@ApiExcludeController()
@Controller('orders/payment')
export class PaymentCallbackController {
  constructor(
    private readonly config: ConfigService<Env, true>,
    private readonly payments: PaymentCallbackService,
  ) {}

  @Post('success/:transactionId')
  @Redirect()
  async success(@Param('transactionId') transactionId: string, @Body() dto?: PaymentCallbackDto) {
    try {
      const outcome = await this.payments.confirm(transactionId, dto?.val_id);
      return this.toStorefront(outcome === 'paid' ? 'payment_success' : 'checkout');
    } catch (error) {
      // The money may have been taken, so the customer must not be asked to pay again.
      if (error instanceof GatewayUnavailableError) return this.toStorefront('payment_pending');
      throw error;
    }
  }

  @Post('fail/:transactionId')
  @Redirect()
  async fail(@Param('transactionId') transactionId: string) {
    await this.payments.abandon(transactionId);
    return this.toStorefront('checkout');
  }

  @Post('cancel/:transactionId')
  @Redirect()
  async cancel(@Param('transactionId') transactionId: string) {
    await this.payments.abandon(transactionId);
    return this.toStorefront('checkout');
  }

  @Post('ipn')
  @HttpCode(200)
  async notify(@Body() dto?: PaymentCallbackDto): Promise<MessageResponse> {
    return { message: await this.payments.confirm(dto?.tran_id, dto?.val_id) };
  }

  private toStorefront(page: string) {
    return { url: new URL(page, this.config.get('FRONTEND_URL', { infer: true })).href, statusCode: 302 };
  }
}
