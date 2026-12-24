import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { uniqueSlug } from '../../common/utils/unique-slug';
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

  findOne(adName: string): Promise<Advertisement | null> {
    return this.advertisements.findOneBy({ adName });
  }

  create(dto: CreateAdvertisementDto): Promise<Advertisement> {
    return this.advertisements.save({ ...dto, status: dto.status ?? 'active', slug: uniqueSlug(dto.adName) });
  }

  async update(slug: string, dto: UpdateAdvertisementDto): Promise<Advertisement> {
    const advertisement = await this.advertisements.findOneByOrFail({ slug });
    return this.advertisements.save(this.advertisements.merge(advertisement, dto));
  }
}
