import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { applySearch, applySort } from '../../common/utils/list-query';
import { uniqueSlug } from '../../common/utils/unique-slug';
import { FirebaseService } from '../auth/firebase.service';
import { Product, VISIBLE_PRODUCT } from '../products/entities/product.entity';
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
    private readonly firebase: FirebaseService,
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
    const seller = await this.users.findOneBy({ slug, role: 'seller', status: 'active' });
    if (!seller) throw new NotFoundException('Seller not found');
    const sellerProducts = await this.products.findBy({ seller_slug: slug, ...VISIBLE_PRODUCT });
    return { ...toPublicSeller(seller), sellerProducts };
  }

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOneBy({ email });
  }

  findBySlug(slug: string): Promise<User | null> {
    return this.users.findOneBy({ slug });
  }

  /** The seller account that a customer applied for. */
  findSellerByCustomer(email: string): Promise<User | null> {
    return this.users.findOneBy({ user_email: email });
  }

  createAdmin(dto: CreateAdminDto): Promise<User> {
    return this.users.save({ ...dto, slug: uniqueSlug(dto.fullName), role: 'admin', status: 'active' });
  }

  async applyAsSeller(dto: SellerApplicationDto, applicant: AuthUser): Promise<User | string> {
    // The storefront shows this exact text.
    if (await this.findByEmail(dto.email)) return 'already exists from  backend !';
    return this.users.save({
      ...dto,
      slug: uniqueSlug(dto.shop.shop_name),
      user_email: applicant.email,
      role: 'seller',
      status: 'inactive',
    });
  }

  async updateProfile(email: string, { shop, ...profile }: UpdateProfileDto): Promise<User> {
    const user = await this.getBy({ email });
    this.users.merge(user, profile);
    if (shop) user.shop = { ...user.shop, ...withoutUndefined(shop) };
    return this.users.save(user);
  }

  async updatePersonalInfo(email: string, dto: UpdatePersonalInfoDto): Promise<User> {
    const { name, avatar, phone, country, state, city, address } = dto;
    const user = await this.getBy({ email });
    this.users.merge(user, { fullName: name, avatar, phone });
    user.address = { country, state, city, address };
    return this.users.save(user);
  }

  async updateAccount(slug: string, dto: UpdateAccountDto, admin: AuthUser): Promise<User> {
    if (dto.status === 'inactive') this.assertNotSelf(slug, admin);
    const user = await this.getBy({ slug });
    return this.users.save(this.users.merge(user, dto));
  }

  /** Blocking a seller also takes their products off the shop. */
  async updateSellerStatus(slug: string, status: string): Promise<User> {
    const seller = await this.getBy({ slug, role: 'seller' });
    return this.dataSource.transaction(async (manager) => {
      await manager.update(Product, { seller_slug: slug }, { status });
      return manager.save(User, { ...seller, status });
    });
  }

  async remove(slug: string, admin: AuthUser): Promise<User> {
    this.assertNotSelf(slug, admin);
    const user = await this.getBy({ slug });
    await this.users.delete({ slug });
    return user;
  }

  async removeAdmin(slug: string, admin: AuthUser): Promise<User> {
    const removed = await this.remove(slug, admin);
    await this.firebase.deleteUserByEmail(removed.email);
    return removed;
  }

  private assertNotSelf(slug: string, admin: AuthUser) {
    if (slug === admin.slug) throw new ConflictException('You cannot remove or block your own account');
  }

  private async getBy(where: Partial<Pick<User, 'slug' | 'email' | 'role'>>): Promise<User> {
    const user = await this.users.findOneBy(where);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }
}

function withoutUndefined<T extends object>(values: T): Partial<T> {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined)) as Partial<T>;
}
