import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Public, Roles } from '../../common/decorators/access.decorators';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { CreateSliderDto, UpdateSliderDto } from './dto/slider.dto';
import { Slider } from './entities/slider.entity';
import { SlidersService } from './sliders.service';

@Roles('admin')
@Controller('slider')
export class SlidersController {
  constructor(private readonly slidersService: SlidersService) {}

  @Public()
  @Get()
  findActive(): Promise<Slider[]> {
    return this.slidersService.findActive();
  }

  @Get('admin')
  findForAdmin(@Query() query: ListQueryDto): Promise<Slider[]> {
    return this.slidersService.findForAdmin(query);
  }

  @Get(':slug')
  findOne(@Param('slug') slug: string): Promise<Slider | null> {
    return this.slidersService.findOne(slug);
  }

  @Post()
  create(@Body() dto: CreateSliderDto): Promise<Slider> {
    return this.slidersService.create(dto);
  }

  @Patch(':slug')
  update(@Param('slug') slug: string, @Body() dto: UpdateSliderDto): Promise<Slider> {
    return this.slidersService.update(slug, dto);
  }

  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<Slider> {
    return this.slidersService.remove(slug);
  }
}
