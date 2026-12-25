import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import type { CreateAdvertisementDto, UpdateAdvertisementDto } from './dto/advertisement.dto';
import { Advertisement } from './entities/advertisement.entity';

@Injectable()
export class AdvertisementsService {
  constructor(@InjectRepository(Advertisement) private readonly advertisements: Repository<Advertisement>) {}

  findAll(): Promise<Advertisement[]> {
    return this.advertisements.find({ order: { createdAt: 'ASC' } });
  }

  findActive(adName: string): Promise<Advertisement | null> {
    return this.advertisements.findOneBy({ adName, status: 'active' });
  }

  findOne(adName: string): Promise<Advertisement> {
    return this.advertisements.findOneByOrFail({ adName });
  }

  create(dto: CreateAdvertisementDto): Promise<Advertisement> {
    return this.advertisements.save({ ...dto, status: dto.status ?? 'active', slug: uniqueSlug(dto.adName) });
  }

  update(slug: string, dto: UpdateAdvertisementDto): Promise<Advertisement> {
    return updateOrFail(this.advertisements, { slug }, dto);
  }
}
