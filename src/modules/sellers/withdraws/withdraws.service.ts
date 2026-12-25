import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { Page } from '../../../common/dto/page.dto';
import { applySearch, applySort, findPage, mapPage } from '../../../common/utils/list-query';
import { updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import { User } from '../../accounts/users/entities/user.entity';
import { SalesService } from '../../sales/orders/sales.service';
import { WithdrawMethodsService } from '../withdraw-methods/withdraw-methods.service';
import {
  toWithdrawDetails,
  type CreateWithdrawDto,
  type DecideWithdrawDto,
  type SellerBalance,
  type WithdrawDetails,
  type WithdrawsQueryDto,
} from './dto/withdraw.dto';
import { Withdraw, type WithdrawStatus } from './entities/withdraw.entity';

@Injectable()
export class WithdrawsService {
  constructor(
    @InjectRepository(Withdraw) private readonly withdraws: Repository<Withdraw>,
    private readonly withdrawMethods: WithdrawMethodsService,
    private readonly salesService: SalesService,
  ) {}

  async create(dto: CreateWithdrawDto, sellerSlug: string): Promise<Withdraw> {
    const method = await this.withdrawMethods.findActive(dto.methodSlug);
    if (!method) throw new BadRequestException('This withdraw method is not available');
    if (dto.amount < method.min || dto.amount > method.max) {
      throw new BadRequestException(`The amount must be from ${method.min} to ${method.max}`);
    }

    return this.withdraws.manager.transaction(async (manager) => {
      // Requests of one seller wait for each other, so that two cannot spend the same money.
      await manager.findOneOrFail(User, { where: { slug: sellerSlug }, lock: { mode: 'pessimistic_write' } });
      const { available } = await this.findBalance(sellerSlug, manager);
      if (dto.amount > available) throw new ConflictException(`Your balance is ${available}`);
      return manager.save(Withdraw, {
        ...dto,
        charge: Math.round(dto.amount * method.charge) / 100,
        sellerSlug,
        slug: uniqueSlug('withdraw'),
      });
    });
  }

  async findAll(query: WithdrawsQueryDto, sellerSlug?: string): Promise<Page<WithdrawDetails>> {
    const qb = this.withdraws
      .createQueryBuilder('withdraw')
      .innerJoinAndSelect('withdraw.seller', 'seller')
      .innerJoinAndSelect('withdraw.method', 'method');
    if (sellerSlug) qb.andWhere({ sellerSlug });
    if (query.status) qb.andWhere({ status: query.status });
    applySearch(qb, 'seller.fullName', query.search);
    applySort(qb, query, { fullName: 'seller.fullName', methodName: 'method.name' });
    return mapPage(await findPage(qb, query), toWithdrawDetails);
  }

  async findBalance(sellerSlug: string, manager = this.withdraws.manager): Promise<SellerBalance> {
    const sumOf = async (status: WithdrawStatus) =>
      Number((await manager.sum(Withdraw, 'amount', { sellerSlug, status })) ?? 0);

    const { amount: earned } = await this.salesService.findSales(sellerSlug, { manager });
    const withdrawn = await sumOf('paid');
    const pending = await sumOf('pending');
    const available = Math.round((earned - withdrawn - pending) * 100) / 100;
    return { earned, withdrawn, pending, available };
  }

  /** Records what an admin did with a request. The money itself is sent outside this system. */
  decide(slug: string, status: DecideWithdrawDto['status']): Promise<Withdraw> {
    return updateOrFail(this.withdraws, { slug }, (withdraw) => {
      if (withdraw.status !== 'pending') {
        throw new ConflictException(`This withdrawal is already ${withdraw.status}`);
      }
      return { status };
    });
  }
}
