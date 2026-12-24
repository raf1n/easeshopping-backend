import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { ListQueryDto } from '../../common/dto/list-query.dto';
import { applySearch, applySort } from '../../common/utils/list-query';
import { uniqueSlug } from '../../common/utils/unique-slug';
import type { CreateSliderDto, UpdateSliderDto } from './dto/slider.dto';
import { Slider } from './entities/slider.entity';

@Injectable()
export class SlidersService {
  constructor(@InjectRepository(Slider) private readonly sliders: Repository<Slider>) {}

  findActive(): Promise<Slider[]> {
    return this.sliders.find({ where: { status: 'active' }, order: { serial: 'ASC' } });
  }

  findForAdmin(query: ListQueryDto): Promise<Slider[]> {
    const qb = this.sliders.createQueryBuilder('slider');
    applySearch(qb, 'slider.titleOne', query.search);
    return applySort(qb, query).getMany();
  }

  findOne(slug: string): Promise<Slider | null> {
    return this.sliders.findOneBy({ slug });
  }

  create(dto: CreateSliderDto): Promise<Slider> {
    return this.sliders.save({ ...dto, slug: uniqueSlug('slider') });
  }

  async update(slug: string, dto: UpdateSliderDto): Promise<Slider> {
    const slider = await this.sliders.findOneByOrFail({ slug });
    return this.sliders.save(this.sliders.merge(slider, dto));
  }

  async remove(slug: string): Promise<Slider> {
    const slider = await this.sliders.findOneByOrFail({ slug });
    await this.sliders.delete({ slug });
    return slider;
  }
}
