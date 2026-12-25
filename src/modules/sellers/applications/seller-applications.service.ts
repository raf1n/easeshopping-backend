import { PasswordResetService } from '@nestjs/authentication';
import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../../../common/decorators/current-user.decorator';
import { applySearch, applySort, findPage } from '../../../common/utils/list-query';
import { updateOrFail } from '../../../common/utils/records';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import { User } from '../../accounts/users/entities/user.entity';
import type {
  ApplicationsQueryDto,
  ApplyAsSellerDto,
  DecideApplicationDto,
  SellerApplicationPage,
} from './dto/seller-application.dto';
import { SellerApplication } from './entities/seller-application.entity';

@Injectable()
export class SellerApplicationsService {
  constructor(
    @InjectRepository(SellerApplication) private readonly applications: Repository<SellerApplication>,
    private readonly passwordReset: PasswordResetService,
  ) {}

  /**
   * A customer can apply again only after a refusal. The new details replace the old ones.
   * The seller gets an account of their own, so it needs an address that the customer does not log in with.
   */
  async apply(dto: ApplyAsSellerDto, { slug: userSlug, email }: AuthUser): Promise<SellerApplication> {
    if (dto.email === email) {
      throw new BadRequestException('Use another email address for the shop than the one you log in with');
    }
    if (!(await this.applications.existsBy({ userSlug }))) {
      return this.applications.save({ ...dto, userSlug, slug: uniqueSlug(dto.shop.shopName) });
    }
    return updateOrFail(this.applications, { userSlug }, ({ status }) => {
      if (status !== 'rejected') throw new ConflictException(`Your application is already ${status}`);
      return { ...dto, status: 'pending' };
    });
  }

  findByCustomer(userSlug: string): Promise<SellerApplication | null> {
    return this.applications.findOneBy({ userSlug });
  }

  findForAdmin(query: ApplicationsQueryDto): Promise<SellerApplicationPage> {
    const qb = this.applications.createQueryBuilder('application');
    if (query.status) qb.where({ status: query.status });
    applySearch(qb, 'application.fullName', query.search);
    return findPage(applySort(qb, query), query);
  }

  /** Approval creates the seller's account, and emails a link to choose its password. */
  async decide(slug: string, { status }: DecideApplicationDto): Promise<SellerApplication> {
    const application = await this.applications.manager.transaction(async (manager) => {
      const decided = await updateOrFail(manager.getRepository(SellerApplication), { slug }, (current) => {
        if (current.status !== 'pending') {
          throw new ConflictException(`This application is already ${current.status}`);
        }
        return { status };
      });
      if (status === 'approved') {
        const { email: userEmail } = await manager.findOneByOrFail(User, { slug: decided.userSlug });
        const { email, fullName, phone, avatar, shop } = decided;
        if (await manager.existsBy(User, { email })) {
          throw new ConflictException('This email address already has an account');
        }
        await manager.insert(User, {
          slug: uniqueSlug(shop.shopName),
          email,
          fullName,
          phone,
          avatar,
          shop,
          userEmail,
          role: 'seller',
        });
      }
      return decided;
    });
    if (status === 'approved') this.passwordReset.request(application.email);
    return application;
  }
}
