import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { Public, Roles } from '../../../common/decorators/access.decorators';
import { ListQueryDto } from '../../../common/dto/list-query.dto';
import { CreateFlashSaleDto, FlashSaleContentDto, UpdateFlashSaleDto } from './dto/flash-sale.dto';
import { FlashSale } from './entities/flash-sale.entity';
import { FlashSaleService } from './flash-sale.service';

@Roles('admin')
@Controller('flash-sale')
export class FlashSaleController {
  constructor(private readonly flashSaleService: FlashSaleService) {}

  @Get()
  findForAdmin(@Query() query: ListQueryDto): Promise<FlashSale[]> {
    return this.flashSaleService.findForAdmin(query);
  }

  @Public()
  @Get('user')
  findActive(): Promise<FlashSale[]> {
    return this.flashSaleService.findActive();
  }

  @Public()
  @Get('content/:name')
  findContent(@Param('name') name: string): Promise<FlashSale | null> {
    return this.flashSaleService.findContent(name);
  }

  @Put('content')
  saveContent(@Body() dto: FlashSaleContentDto): Promise<FlashSale> {
    return this.flashSaleService.saveContent(dto);
  }

  @Post()
  create(@Body() dto: CreateFlashSaleDto): Promise<FlashSale> {
    return this.flashSaleService.create(dto);
  }

  @Patch(':slug')
  update(@Param('slug') slug: string, @Body() dto: UpdateFlashSaleDto): Promise<FlashSale> {
    return this.flashSaleService.update(slug, dto);
  }

  @Delete(':slug')
  remove(@Param('slug') slug: string): Promise<FlashSale> {
    return this.flashSaleService.remove(slug);
  }
}
