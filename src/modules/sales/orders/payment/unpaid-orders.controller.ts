import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Public } from '../../../../common/decorators/access.decorators';
import { MessageResponse } from '../../../../common/dto/message-response.dto';
import { CronGuard } from '../../../../common/guards/cron.guard';
import { UnpaidOrdersService } from './unpaid-orders.service';

/** For hosting that stops the app between requests, where the app's own timer cannot be relied on. */
@Public()
@UseGuards(CronGuard)
@ApiExcludeController()
@Controller('cron/unpaid-orders')
export class UnpaidOrdersController {
  constructor(private readonly unpaidOrders: UnpaidOrdersService) {}

  @Get()
  async close(): Promise<MessageResponse> {
    await this.unpaidOrders.closeAbandoned();
    return { message: 'Unpaid orders were checked' };
  }
}
