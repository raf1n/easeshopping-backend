import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Public, Roles } from '../../common/decorators/access.decorators';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { CreateBrandDto, UpdateBrandDto } from './dto/brand.dto';
import { Brand } from './entities/brand.entity';
import { BrandsService } from './brands.service';

@Roles('admin')
@Controller('brands')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Public()
  @Get('allbrands')
  findActive(): Promise<Brand[]> {
    return this.brandsService.findActive();
  }

  @Get()
  findForAdmin(@Query() query: ListQueryDto): Promise<Brand[]> {
    return this.brandsService.findForAdmin(query);
  }

  @Public()
  @Get(':slug')
  findOne(@Param('slug') slug: string): Promise<Brand | null> {
    return this.brandsService.findOne(slug);
  }

  @Post()
  create(@Body() dto: CreateBrandDto): Promise<Brand> {
    return this.brandsService.create(dto);
  }

  @Patch(':slug')
  update(@Param('slug') slug: string, @Body() dto: UpdateBrandDto): Promise<Brand> {
    return this.brandsService.update(slug, dto);
  }

  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<Brand> {
    return this.brandsService.remove(slug);
  }
}
