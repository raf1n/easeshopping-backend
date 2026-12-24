import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { ListQueryDto } from '../../../common/dto/list-query.dto';
import { applySearch, applySort } from '../../../common/utils/list-query';
import { applyChanges, removeOrFail, updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import type { CreateWithdrawMethodDto, UpdateWithdrawMethodDto } from './dto/withdraw-method.dto';
import { WithdrawMethod } from './entities/withdraw-method.entity';

@Injectable()
export class WithdrawMethodsService {
  constructor(@InjectRepository(WithdrawMethod) private readonly methods: Repository<WithdrawMethod>) {}

  findAll(query: ListQueryDto): Promise<WithdrawMethod[]> {
    const qb = this.methods.createQueryBuilder('method');
    applySearch(qb, 'method.name', query.search);
    return applySort(qb, query).getMany();
  }

  findOne(slug: string): Promise<WithdrawMethod> {
    return this.methods.findOneByOrFail({ slug });
  }

  /** Null when sellers cannot use the method. */
  findActive(slug: string): Promise<WithdrawMethod | null> {
    return this.methods.findOneBy({ slug, status: 'active' });
  }

  async create(dto: CreateWithdrawMethodDto): Promise<WithdrawMethod> {
    assertLimits(dto);
    return this.methods.save({ ...dto, status: dto.status ?? 'active', slug: uniqueSlug(dto.name) });
  }

  update(slug: string, dto: UpdateWithdrawMethodDto): Promise<WithdrawMethod> {
    return updateOrFail(this.methods, { slug }, (method) => {
      assertLimits(applyChanges({ ...method }, dto));
      return dto;
    });
  }

  remove(slug: string): Promise<WithdrawMethod> {
    return removeOrFail(this.methods, { slug });
  }
}

function assertLimits({ min, max }: Pick<WithdrawMethod, 'min' | 'max'>) {
  if (min > max) throw new BadRequestException('The minimum cannot be more than the maximum');
}
