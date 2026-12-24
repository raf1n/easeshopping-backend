import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { Page } from '../../../common/dto/page.dto';
import { applySearch, applySort, findPage } from '../../../common/utils/list-query';
import { updateOrFail } from '../../../common/utils/records';
import type { DecidePaymentDto, PaymentsQueryDto } from './dto/payment.dto';
import { Payment } from './entities/payment.entity';

@Injectable()
export class PaymentsService {
  constructor(@InjectRepository(Payment) private readonly payments: Repository<Payment>) {}

  findAll(query: PaymentsQueryDto): Promise<Page<Payment>> {
    const qb = this.payments.createQueryBuilder('payment');
    if (query.status) qb.where({ status: query.status });
    applySearch(qb, 'payment.transactionId', query.search);
    return findPage(applySort(qb, query), query);
  }

  decide(id: string, status: DecidePaymentDto['status']): Promise<Payment> {
    return updateOrFail(this.payments, { id }, (payment) => {
      if (payment.status !== 'needs_review') {
        throw new ConflictException(`This payment is already ${payment.status}`);
      }
      return { status };
    });
  }
}
