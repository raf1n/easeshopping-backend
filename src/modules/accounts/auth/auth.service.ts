import {
  AuthenticationError,
  EmailVerificationService,
  PasswordResetService,
  TokenService,
} from '@nestjs/authentication';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../../../common/decorators/current-user.decorator';
import { uniqueSlug } from '../../../common/utils/unique-slug';
import { MailService } from '../../mail/mail.service';
import { User, type UserRole } from '../users/entities/user.entity';
import type {
  ChangePasswordDto,
  LoginDto,
  LoginResponse,
  RegisterDto,
  ResetPasswordDto,
  TokensResponse,
} from './dto/auth.dto';
import { PasswordsService } from './passwords/passwords.service';

const INVALID_LINK = 'This link has expired or was already used';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly passwords: PasswordsService,
    private readonly tokens: TokenService,
    private readonly emailVerification: EmailVerificationService,
    private readonly passwordReset: PasswordResetService,
    private readonly mailService: MailService,
  ) {}

  // Signing up

  /** Never tells the caller whether the address already has an account. Its owner gets a password link instead. */
  async register({ fullName, email, password }: RegisterDto): Promise<void> {
    this.mailService.assertConfigured();
    // Hashed first, so that the answer takes as long for an address that is taken.
    const hash = await this.passwords.hash(password);
    const inserted = await this.users
      .createQueryBuilder()
      .insert()
      .values({ slug: uniqueSlug(fullName), email, fullName })
      .orIgnore()
      .returning('id')
      .execute();
    const [created] = inserted.raw as Pick<User, 'id'>[];
    if (!created) return this.requestPasswordLink(email);
    await this.passwords.save(created.id, hash);
    this.sendVerificationLink({ id: created.id, email });
  }

  async resendVerification(email: string): Promise<void> {
    this.mailService.assertConfigured();
    const user = await this.users.findOneBy({ email, emailVerified: false, status: 'active' });
    if (user) this.sendVerificationLink(user);
  }

  /** Signs active customers in. Staff, who log in on the panel, only get their address confirmed. */
  async verifyEmail(token: string): Promise<LoginResponse | undefined> {
    const verified = await this.emailVerification.verify(token);
    if (!verified) throw new BadRequestException(INVALID_LINK);
    const customer = await this.users.findOneBy({ id: verified.userId, role: 'buyer', status: 'active' });
    return customer ? this.signIn(customer) : undefined;
  }

  // Signing in and out

  /** Signs in users who have one of these roles. Says why it refuses only to people who know the password. */
  async login({ email, password }: LoginDto, roles: UserRole[]): Promise<LoginResponse> {
    const user = await this.users.findOneBy({ email });
    const isCorrect = await this.passwords.isCorrect(user?.id, password);
    if (!user || !isCorrect) throw new UnauthorizedException('Wrong email or password');

    if (!roles.includes(user.role)) throw new ForbiddenException(`Log in on the ${user.role} login page`);
    if (!user.emailVerified) throw new ForbiddenException('Confirm your email address first');
    if (user.status !== 'active') throw new ForbiddenException('This account is not active');

    return this.signIn(user);
  }

  /** Swaps a refresh token for the next pair of tokens. */
  async refresh(token: string): Promise<TokensResponse> {
    try {
      const { accessToken, refreshToken } = await this.tokens.refresh(token, {
        claims: async (claims, userId) => {
          await this.assertActive(userId);
          return claims;
        },
      });
      return { accessToken, refreshToken };
    } catch (error) {
      if (error instanceof AuthenticationError) throw new UnauthorizedException('Log in again');
      throw error;
    }
  }

  async logout(refreshToken: string): Promise<void> {
    await this.tokens.revoke(refreshToken);
  }

  // Passwords

  /** Emails a link to choose a password, if the address has an active account. */
  requestPasswordLink(email: string): void {
    this.mailService.assertConfigured();
    this.passwordReset.request(email);
  }

  async resetPassword({ token, password }: ResetPasswordDto): Promise<void> {
    if (!(await this.passwordReset.reset(token, password))) throw new BadRequestException(INVALID_LINK);
  }

  /** Signs out every device, then signs this one in again. */
  async changePassword(
    { id }: AuthUser,
    { currentPassword, newPassword }: ChangePasswordDto,
  ): Promise<TokensResponse> {
    if (!(await this.passwords.isCorrect(id, currentPassword))) {
      throw new BadRequestException('The current password is wrong');
    }
    await this.passwords.save(id, await this.passwords.hash(newPassword));
    await this.tokens.revokeAll(id);
    return this.startSession(id);
  }

  private async signIn(user: User): Promise<LoginResponse> {
    const { id: userId, slug, role, email, fullName, avatar, phone, address } = user;
    const tokens = await this.startSession(userId);
    return { ...tokens, userId, slug, role, email, fullName, avatar, phone, address };
  }

  private async startSession(userId: string): Promise<TokensResponse> {
    const { accessToken, refreshToken } = await this.tokens.issue(userId);
    return { accessToken, refreshToken };
  }

  private async assertActive(id: string): Promise<void> {
    if (!(await this.users.existsBy({ id, status: 'active' })))
      throw new UnauthorizedException('Log in again');
  }

  /** Not awaited by callers: a slower answer would reveal that the address was new. */
  private sendVerificationLink(user: Pick<User, 'id' | 'email'>): void {
    this.emailVerification
      .send(user)
      .catch((error: Error) => this.logger.error(`A verification email was not sent: ${error.message}`));
  }
}
