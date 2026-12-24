import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { uniqueSlug } from '../../common/utils/unique-slug';
import { User, type UserRole } from '../users/entities/user.entity';
import type { LoginDto, LoginResponse } from './dto/login.dto';
import { IdentityVerifier } from './identity-verifier';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
    private readonly identity: IdentityVerifier,
  ) {}

  /** Storefront login. Creates a customer account on the first visit. */
  async loginCustomer(dto: LoginDto): Promise<LoginResponse> {
    const identity = await this.identity.verify(dto.tokenType, dto.token);
    if (!identity) return this.notSignedIn();

    const user =
      (await this.users.findOneBy({ email: identity.email })) ??
      (await this.createCustomer(identity.email, dto));
    return user.role === 'buyer' ? this.signIn(user) : this.notSignedIn(user.role);
  }

  /** Admin panel login, for existing sellers and admins only. */
  async loginStaff(dto: LoginDto): Promise<LoginResponse> {
    const identity = await this.identity.verify(dto.tokenType, dto.token);
    const user = identity && (await this.users.findOneBy({ email: identity.email }));
    if (!user) return this.notSignedIn();
    return user.role === 'buyer' ? this.notSignedIn(user.role) : this.signIn(user);
  }

  /** Reads the user on every request, so blocking someone or changing their role applies at once. */
  async findUserByToken(token: string): Promise<AuthUser | undefined> {
    try {
      const { sub } = await this.jwt.verifyAsync<{ sub: string }>(token);
      const user = await this.users.findOne({
        select: { slug: true, email: true, role: true },
        where: { id: sub, status: 'active' },
      });
      return user ?? undefined;
    } catch {
      return undefined;
    }
  }

  private async createCustomer(email: string, { fullName, avatar, tokenType }: LoginDto): Promise<User> {
    // Two first logins can arrive together, so an existing row is not an error.
    await this.users
      .createQueryBuilder()
      .insert()
      .values({
        slug: uniqueSlug(fullName),
        email,
        fullName,
        avatar,
        tokenType,
        role: 'buyer',
        status: 'active',
      })
      .orIgnore()
      .execute();
    return this.users.findOneByOrFail({ email });
  }

  private signIn(user: User): LoginResponse {
    if (user.status !== 'active') return this.notSignedIn(user.role);
    return {
      access_token: this.jwt.sign({ sub: user.id }),
      slug: user.slug,
      role: user.role,
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      avatar: user.avatar,
      phone: user.phone ?? '',
      address: user.address,
    };
  }

  private notSignedIn(role: UserRole | null = null): LoginResponse {
    return { access_token: null, slug: null, role };
  }
}
