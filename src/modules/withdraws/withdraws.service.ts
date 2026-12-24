import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { uniqueSlug } from '../../common/utils/unique-slug';
import { WithdrawMethodsService } from '../withdraw-methods/withdraw-methods.service';
import type { CreateWithdrawDto } from './dto/create-withdraw.dto';
import { Withdraw } from './entities/withdraw.entity';

@Injectable()
export class WithdrawsService {
  constructor(
    @InjectRepository(Withdraw) private readonly withdraws: Repository<Withdraw>,
    private readonly withdrawMethods: WithdrawMethodsService,
  ) {}

  async create(dto: CreateWithdrawDto, seller: AuthUser): Promise<Withdraw> {
    const method = await this.withdrawMethods.findOne(dto.method);
    if (method?.status !== 'active') throw new BadRequestException('This withdraw method is not available');
    if (dto.amount < method.min || dto.amount > method.max) {
      throw new BadRequestException(`The amount must be from ${method.min} to ${method.max}`);
    }
    return this.withdraws.save({ ...dto, sellerSlug: seller.slug, slug: uniqueSlug('withdraw') });
  }

  /** Admins see every withdrawal, and sellers see their own. */
  findAll(user: AuthUser): Promise<Withdraw[]> {
    const where = user.role === 'admin' ? {} : { sellerSlug: user.slug };
    return this.withdraws.find({ where, order: { createdAt: 'ASC' } });
  }
}
