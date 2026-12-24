import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { MessageResponse } from '../../common/dto/message-response.dto';
import { assertSelfOrAdmin } from '../../common/utils/ownership';
import { AddressesService } from './addresses.service';
import { AddressDto } from './dto/address.dto';
import { Address } from './entities/address.entity';

@Controller('addresses')
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) {}

  @Post()
  async create(@Body() dto: AddressDto, @CurrentUser() user: AuthUser): Promise<MessageResponse> {
    await this.addressesService.create(dto, user);
    return { message: 'Success' };
  }

  @Get(':email')
  findByAccount(@Param('email') email: string, @CurrentUser() user: AuthUser): Promise<Address[]> {
    assertSelfOrAdmin(user, { email });
    return this.addressesService.findByAccount(email);
  }

  @Put(':slug')
  update(
    @Param('slug') slug: string,
    @Body() dto: AddressDto,
    @CurrentUser() user: AuthUser,
  ): Promise<Address> {
    return this.addressesService.update(slug, dto, user);
  }

  @Delete(':slug')
  remove(@Param('slug') slug: string, @CurrentUser() user: AuthUser): Promise<Address> {
    return this.addressesService.remove(slug, user);
  }
}
