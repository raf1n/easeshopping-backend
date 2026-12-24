import {
  EmailVerificationService,
  PasswordHasher,
  PasswordResetService,
  TokenService,
} from '@nestjs/authentication';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { uniqueSlug } from '../../common/utils/unique-slug';
import { MailService } from '../mail/mail.service';
import { User } from '../users/entities/user.entity';
import type { ChangePasswordDto, RegisterDto, ResetPasswordDto, TokensResponse } from './dto/auth.dto';
import { PasswordsService } from './passwords.service';
import { SessionsService } from './sessions.service';

const INVALID_LINK = 'This link has expired or was already used';

/** Sign-up, email verification and passwords. */
@Injectable()
export class AccountsService {
  private readonly logger = new Logger(AccountsService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly emailVerification: EmailVerificationService,
    private readonly passwordReset: PasswordResetService,
    private readonly passwordHasher: PasswordHasher,
    private readonly passwords: PasswordsService,
    private readonly tokens: TokenService,
    private readonly sessions: SessionsService,
    private readonly mailService: MailService,
  ) {}

  /** Never tells the caller whether the address already has an account. Its owner gets a password link instead. */
  async register({ fullName, email, password }: RegisterDto): Promise<void> {
    this.mailService.assertConfigured();
    // Hashed first, so that the answer takes as long for an address that is taken.
    const hash = await this.passwordHasher.hash(password);
    const { raw } = await this.users
      .createQueryBuilder()
      .insert()
      .values({ slug: uniqueSlug(fullName), email, fullName })
      .orIgnore()
      .returning('id')
      .execute();
    const [created] = raw;
    if (!created) return this.requestPasswordReset(email);
    await this.passwords.saveHash(created.id, hash);
    this.sendVerification({ id: created.id, email });
  }

  async resendVerification(email: string): Promise<void> {
    this.mailService.assertConfigured();
    const user = await this.users.findOneBy({ email, emailVerified: false, status: 'active' });
    if (user) this.sendVerification(user);
  }

  async verifyEmail(token: string): Promise<void> {
    if (!(await this.emailVerification.verify(token))) throw new BadRequestException(INVALID_LINK);
  }

  requestPasswordReset(email: string): void {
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
    await this.passwords.change(id, newPassword);
    await this.tokens.revokeAll(id);
    return this.sessions.start(id);
  }

  /** Not awaited by callers: a slower answer would reveal that the address was new. */
  private sendVerification(user: Pick<User, 'id' | 'email'>): void {
    this.emailVerification
      .send(user)
      .catch((error: Error) => this.logger.error(`A verification email was not sent: ${error.message}`));
  }
}
