import { Body, Controller, Delete, ForbiddenException, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiCreatedResponse, getSchemaPath } from '@nestjs/swagger';
import { OptionalAuth, Public, Roles } from '../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { assertSelfOrAdmin } from '../../common/utils/ownership';
import { CreateAdminDto, SellerApplicationDto } from './dto/create-user.dto';
import {
  UpdateAccountDto,
  UpdatePersonalInfoDto,
  UpdateProfileDto,
  UpdateSellerStatusDto,
} from './dto/update-user.dto';
import { UserQueryDto } from './dto/user-query.dto';
import { PublicSeller, SellerWithProducts } from './dto/user-response.dto';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Roles('admin')
  @Post('add_admin')
  createAdmin(@Body() dto: CreateAdminDto): Promise<User> {
    return this.usersService.createAdmin(dto);
  }

  @ApiCreatedResponse({
    description: 'The application, or a message when the email address already has an account.',
    schema: { oneOf: [{ $ref: getSchemaPath(User) }, { type: 'string' }] },
  })
  @Post('seller_apply')
  applyAsSeller(@Body() dto: SellerApplicationDto, @CurrentUser() user: AuthUser): Promise<User | string> {
    return this.usersService.applyAsSeller(dto, user);
  }

  @Roles('admin')
  @Get('admins')
  findAdmins(@Query() query: UserQueryDto): Promise<User[]> {
    return this.usersService.findByRole('admin', query);
  }

  @Roles('admin')
  @Get('customers')
  findCustomers(@Query() query: UserQueryDto): Promise<User[]> {
    return this.usersService.findByRole('buyer', query);
  }

  /** Anyone can list active sellers. Admins can also list the others. */
  @OptionalAuth()
  @Get('sellers')
  findSellers(@Query() query: UserQueryDto, @CurrentUser() user?: AuthUser): Promise<PublicSeller[]> {
    if (query.status !== 'active' && user?.role !== 'admin') throw new ForbiddenException();
    return this.usersService.findPublicSellers(query);
  }

  @Public()
  @Get('sellerWithProducts/:slug')
  findSellerWithProducts(@Param('slug') slug: string): Promise<SellerWithProducts> {
    return this.usersService.findSellerWithProducts(slug);
  }

  @Get('seller/:email')
  findSellerByCustomer(@Param('email') email: string, @CurrentUser() user: AuthUser): Promise<User | null> {
    assertSelfOrAdmin(user, { email });
    return this.usersService.findSellerByCustomer(email);
  }

  @Get('private/:slug')
  findBySlug(@Param('slug') slug: string, @CurrentUser() user: AuthUser): Promise<User | null> {
    assertSelfOrAdmin(user, { slug });
    return this.usersService.findBySlug(slug);
  }

  @Get(':email')
  findByEmail(@Param('email') email: string, @CurrentUser() user: AuthUser): Promise<User | null> {
    assertSelfOrAdmin(user, { email });
    return this.usersService.findByEmail(email);
  }

  @Patch('update-profile-info')
  updatePersonalInfo(
    @Query('email') email: string,
    @Body() dto: UpdatePersonalInfoDto,
    @CurrentUser() user: AuthUser,
  ): Promise<User> {
    assertSelfOrAdmin(user, { email });
    return this.usersService.updatePersonalInfo(email, dto);
  }

  @Patch('profile/:email')
  updateProfile(
    @Param('email') email: string,
    @Body() dto: UpdateProfileDto,
    @CurrentUser() user: AuthUser,
  ): Promise<User> {
    assertSelfOrAdmin(user, { email });
    return this.usersService.updateProfile(email, dto);
  }

  @Roles('seller', 'admin')
  @Patch('shop/:email')
  updateShop(
    @Param('email') email: string,
    @Body() dto: UpdateProfileDto,
    @CurrentUser() user: AuthUser,
  ): Promise<User> {
    assertSelfOrAdmin(user, { email });
    return this.usersService.updateProfile(email, dto);
  }

  @Roles('admin')
  @Patch('edit-status/:slug')
  updateAccount(
    @Param('slug') slug: string,
    @Body() dto: UpdateAccountDto,
    @CurrentUser() admin: AuthUser,
  ): Promise<User> {
    return this.usersService.updateAccount(slug, dto, admin);
  }

  @Roles('admin')
  @Patch('edit-seller-status/:slug')
  updateSellerStatus(@Param('slug') slug: string, @Body() { status }: UpdateSellerStatusDto): Promise<User> {
    return this.usersService.updateSellerStatus(slug, status);
  }

  @Roles('admin')
  @Delete('deleteAdmin/:slug')
  removeAdmin(@Param('slug') slug: string, @CurrentUser() admin: AuthUser): Promise<User> {
    return this.usersService.remove(slug, admin);
  }

  @Roles('admin')
  @Delete(':slug')
  remove(@Param('slug') slug: string, @CurrentUser() admin: AuthUser): Promise<User> {
    return this.usersService.remove(slug, admin);
  }
}
