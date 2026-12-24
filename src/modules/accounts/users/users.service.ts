import { PasswordResetService } from '@nestjs/authentication';
import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import type { AuthUser } from '../../../common/decorators/current-user.decorator';
import type { Status } from '../../../common/status';
import { applySearch, applySort } from '../../../common/utils/list-query';
import { applyChanges, removeOrFail, updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import { Password } from '../auth/passwords/password.entity';
import { Product, VISIBLE_PRODUCT } from '../../catalog/products/entities/product.entity';
import type { CreateAdminDto, SellerApplicationDto } from './dto/create-user.dto';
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

  /** The seller account that a customer applied for, or null when they never applied. */
  findSellerByCustomer(email: string): Promise<User | null> {
    return this.users.findOneBy({ userEmail: email });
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

  async applyAsSeller(dto: SellerApplicationDto, applicant: AuthUser): Promise<User> {
    if (await this.users.existsBy({ email: dto.email })) {
      throw new ConflictException('This email address already has an account');
    }
    return this.users.save({
      ...dto,
      slug: uniqueSlug(dto.shop.shopName),
      userEmail: applicant.email,
      role: 'seller',
      status: 'inactive',
    });
  }

  async updateProfile(email: string, { shop, ...profile }: UpdateProfileDto): Promise<User> {
    const user = await this.findByEmail(email);
    if (shop) user.shop = applyChanges({ ...user.shop }, shop);
    return this.users.save(applyChanges(user, profile));
  }

  async updatePersonalInfo(email: string, dto: UpdatePersonalInfoDto): Promise<User> {
    const { name, avatar, phone, country, state, city, address } = dto;
    return updateOrFail(
      this.users,
      { email },
      { fullName: name, avatar, phone, address: { country, state, city, address } },
    );
  }

  async updateAccount(slug: string, dto: UpdateAccountDto, admin: AuthUser): Promise<User> {
    if (dto.status === 'inactive') this.assertNotSelf(slug, admin);
    return this.saveAccount(applyChanges(await this.findBySlug(slug), dto));
  }

  async updateSellerStatus(slug: string, status: Status): Promise<User> {
    const seller = await this.users.findOneByOrFail({ slug, role: 'seller' });
    return this.saveAccount({ ...seller, status });
  }

  remove(slug: string, admin: AuthUser): Promise<User> {
    this.assertNotSelf(slug, admin);
    return removeOrFail(this.users, { slug });
  }

  /**
   * Blocking a seller also takes their products off the shop.
   * An approved seller without a password is emailed a link to choose one.
   */
  private async saveAccount(user: User): Promise<User> {
    if (user.role !== 'seller') return this.users.save(user);

    const isBlocked = user.status !== 'active';
    const seller = await this.dataSource.transaction(async (manager) => {
      await manager.update(Product, { sellerSlug: user.slug }, { isSellerBlocked: isBlocked });
      return manager.save(User, user);
    });
    const hasPassword = await this.dataSource.manager.existsBy(Password, { userId: seller.id });
    if (!isBlocked && !hasPassword) this.passwordReset.request(seller.email);
    return seller;
  }

  private assertNotSelf(slug: string, admin: AuthUser) {
    if (slug === admin.slug) throw new ConflictException('You cannot remove or block your own account');
  }
}
