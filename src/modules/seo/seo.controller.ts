import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { Public, Roles } from '../../common/decorators/access.decorators';
import { CreateSeoDto, UpdateSeoDto } from './dto/seo.dto';
import { Seo } from './entities/seo.entity';
import { SeoService } from './seo.service';

@Roles('admin')
@Controller('seo')
export class SeoController {
  constructor(private readonly seoService: SeoService) {}

  @Public()
  @Get()
  findAll(): Promise<Seo[]> {
    return this.seoService.findAll();
  }

  @Public()
  @Get(':topic')
  findOne(@Param('topic') topic: string): Promise<Seo | null> {
    return this.seoService.findOne(topic);
  }

  @Post()
  create(@Body() dto: CreateSeoDto): Promise<Seo> {
    return this.seoService.create(dto);
  }

  @Patch(':topic')
  update(@Param('topic') topic: string, @Body() dto: UpdateSeoDto): Promise<Seo> {
    return this.seoService.update(topic, dto);
  }
}
