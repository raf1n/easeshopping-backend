import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import type { CreateSeoDto, UpdateSeoDto } from './dto/seo.dto';
import { Seo } from './entities/seo.entity';

@Injectable()
export class SeoService {
  constructor(@InjectRepository(Seo) private readonly seo: Repository<Seo>) {}

  findAll(): Promise<Seo[]> {
    return this.seo.find({ order: { createdAt: 'ASC' } });
  }

  findOne(topic: string): Promise<Seo> {
    return this.seo.findOneByOrFail({ topic });
  }

  create(dto: CreateSeoDto): Promise<Seo> {
    return this.seo.save({ ...dto, slug: uniqueSlug(`seo ${dto.topic}`) });
  }

  update(topic: string, dto: UpdateSeoDto): Promise<Seo> {
    return updateOrFail(this.seo, { topic }, dto);
  }
}
