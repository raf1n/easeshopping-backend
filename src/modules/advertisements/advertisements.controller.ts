import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { Public, Roles } from '../../common/decorators/access.decorators';
import { AdvertisementsService } from './advertisements.service';
import { CreateAdvertisementDto, UpdateAdvertisementDto } from './dto/advertisement.dto';
import { Advertisement } from './entities/advertisement.entity';

@Roles('admin')
@Controller('advertisements')
export class AdvertisementsController {
  constructor(private readonly advertisementsService: AdvertisementsService) {}

  @Get()
  findAll(): Promise<Advertisement[]> {
    return this.advertisementsService.findAll();
  }

  @Public()
  @Get('home/:name')
  findActive(@Param('name') name: string): Promise<Advertisement | null> {
    return this.advertisementsService.findActive(name);
  }

  @Get(':name')
  findOne(@Param('name') name: string): Promise<Advertisement | null> {
    return this.advertisementsService.findOne(name);
  }

  @Post()
  create(@Body() dto: CreateAdvertisementDto): Promise<Advertisement> {
    return this.advertisementsService.create(dto);
  }

  @Patch(':slug')
  update(@Param('slug') slug: string, @Body() dto: UpdateAdvertisementDto): Promise<Advertisement> {
    return this.advertisementsService.update(slug, dto);
  }
}
