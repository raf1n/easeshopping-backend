import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { uniqueSlug } from '../../common/utils/unique-slug';
import type { CreateSeoDto, UpdateSeoDto } from './dto/seo.dto';
import { Seo } from './entities/seo.entity';

@Injectable()
export class SeoService {
  constructor(@InjectRepository(Seo) private readonly seo: Repository<Seo>) {}

  findAll(): Promise<Seo[]> {
    return this.seo.find({ order: { createdAt: 'ASC' } });
  }

  findOne(topic: string): Promise<Seo | null> {
    return this.seo.findOneBy({ topic });
  }

  create(dto: CreateSeoDto): Promise<Seo> {
    return this.seo.save({ ...dto, slug: uniqueSlug(`seo ${dto.topic}`) });
  }

  async update(topic: string, dto: UpdateSeoDto): Promise<Seo> {
    const seo = await this.seo.findOneByOrFail({ topic });
    return this.seo.save(this.seo.merge(seo, dto));
  }
}
