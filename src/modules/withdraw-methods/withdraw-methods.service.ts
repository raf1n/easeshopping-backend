import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { ListQueryDto } from '../../common/dto/list-query.dto';
import { applySearch, applySort } from '../../common/utils/list-query';
import { uniqueSlug } from '../../common/utils/unique-slug';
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

  findOne(slug: string): Promise<WithdrawMethod | null> {
    return this.methods.findOneBy({ slug });
  }

  async create(dto: CreateWithdrawMethodDto): Promise<WithdrawMethod> {
    assertLimits(dto);
    return this.methods.save({ ...dto, status: dto.status ?? 'active', slug: uniqueSlug(dto.name) });
  }

  async update(slug: string, dto: UpdateWithdrawMethodDto): Promise<WithdrawMethod> {
    const method = this.methods.merge(await this.methods.findOneByOrFail({ slug }), dto);
    assertLimits(method);
    return this.methods.save(method);
  }

  async remove(slug: string): Promise<WithdrawMethod> {
    const method = await this.methods.findOneByOrFail({ slug });
    await this.methods.delete({ slug });
    return method;
  }
}

function assertLimits({ min, max }: Pick<WithdrawMethod, 'min' | 'max'>) {
  if (min > max) throw new BadRequestException('The minimum cannot be more than the maximum');
}
