import { OmitType } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PagedQueryDto } from '../../../../common/dto/list-query.dto';
import { PageOf } from '../../../../common/dto/page.dto';
import { Payment, PAYMENT_RECORD_STATUSES, type PaymentRecordStatus } from '../entities/payment.entity';

export class PaymentsQueryDto extends PagedQueryDto {
  @IsOptional()
  @IsIn(PAYMENT_RECORD_STATUSES)
  status?: PaymentRecordStatus;
}

export class DecidePaymentDto {
  @IsIn(['refunded', 'resolved'])
  status: 'refunded' | 'resolved';
}

export class PaymentRecord extends OmitType(Payment, ['order', 'user'] as const) {}

export class PaymentPage extends PageOf(PaymentRecord) {}
