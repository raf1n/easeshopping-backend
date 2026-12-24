import { PasswordResetService } from '@nestjs/authentication';
import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import type { AuthUser } from '../../../common/decorators/current-user.decorator';
import type { Status } from '../../../common/status';
import { applySearch, applySort } from '../../../common/utils/list-query';
import { applyChanges, removeOrFail, updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import { Product, VISIBLE_PRODUCT } from '../../catalog/products/entities/product.entity';
import type { CreateAdminDto } from './dto/create-user.dto';
import type { UpdateAccountDto, UpdatePersonalInfoDto, UpdateProfileDto } from './dto/update-user.dto';
import type { UserQueryDto } from './dto/user-query.dto';
import { toPublicSeller, type PublicSeller, type SellerWithProducts } from './dto/user-response.dto';
import { User, type UserRole } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Product) private readonly products: Repository<Product>,
    private readonly dataSource: DataSource,
    private readonly passwordReset: PasswordResetService,
  ) {}

  findByRole(role: UserRole, query: UserQueryDto): Promise<User[]> {
    const qb = this.users.createQueryBuilder('user').where({ role });
    if (query.status) qb.andWhere({ status: query.status });
    applySearch(qb, 'user.fullName', query.search);
    return applySort(qb, query).getMany();
  }

  async findPublicSellers(query: UserQueryDto): Promise<PublicSeller[]> {
    const sellers = await this.findByRole('seller', query);
    return sellers.map(toPublicSeller);
  }

  async findSellerWithProducts(slug: string): Promise<SellerWithProducts> {
    const seller = await this.users.findOneByOrFail({ slug, role: 'seller', status: 'active' });
    const sellerProducts = await this.products.findBy({ sellerSlug: slug, ...VISIBLE_PRODUCT });
    return { ...toPublicSeller(seller), sellerProducts };
  }

  findByEmail(email: string): Promise<User> {
    return this.users.findOneByOrFail({ email });
  }

  findBySlug(slug: string): Promise<User> {
    return this.users.findOneByOrFail({ slug });
  }

  async createAdmin(dto: CreateAdminDto): Promise<User> {
    const admin = await this.users.save({
      ...dto,
      slug: uniqueSlug(dto.fullName),
      role: 'admin',
      status: 'active',
    });
    this.passwordReset.request(admin.email);
    return admin;
  }

  updateProfile(email: string, { shop, ...profile }: UpdateProfileDto): Promise<User> {
    return updateOrFail(this.users, { email }, (user) => ({
      ...profile,
      shop: shop && applyChanges({ ...user.shop }, shop),
    }));
  }

  updatePersonalInfo(email: string, dto: UpdatePersonalInfoDto): Promise<User> {
    const { name, avatar, phone, country, state, city, address } = dto;
    return updateOrFail(
      this.users,
      { email },
      { fullName: name, avatar, phone, address: { country, state, city, address } },
    );
  }

  updateAccount(slug: string, dto: UpdateAccountDto, admin: AuthUser): Promise<User> {
    if (dto.status === 'inactive') this.assertNotSelf(slug, admin);
    return this.changeAccount({ slug }, dto);
  }

  updateSellerStatus(slug: string, status: Status): Promise<User> {
    return this.changeAccount({ slug, role: 'seller' }, { status });
  }

  remove(slug: string, admin: AuthUser): Promise<User> {
    this.assertNotSelf(slug, admin);
    return removeOrFail(this.users, { slug });
  }

  /** Blocking a seller also takes their products off the shop. */
  private changeAccount(where: { slug: string; role?: UserRole }, changes: UpdateAccountDto): Promise<User> {
    return this.dataSource.transaction(async (manager) => {
      if (changes.status) {
        const isSellerBlocked = changes.status !== 'active';
        await manager.update(Product, { sellerSlug: where.slug }, { isSellerBlocked });
      }
      return updateOrFail(manager.getRepository(User), where, changes);
    });
  }

  private assertNotSelf(slug: string, admin: AuthUser) {
    if (slug === admin.slug) throw new ConflictException('You cannot remove or block your own account');
  }
}
