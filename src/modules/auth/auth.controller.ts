import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { SkipThrottle, ThrottlerGuard } from '@nestjs/throttler';
import { Public } from '../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../common/decorators/current-user.decorator';
import { MessageResponse } from '../../common/dto/message-response.dto';
import { AccountsService } from './accounts.service';
import {
  ChangePasswordDto,
  EmailDto,
  RefreshTokenDto,
  RegisterDto,
  ResetPasswordDto,
  TokensResponse,
  VerifyEmailDto,
} from './dto/auth.dto';
import { LimitEmails } from './rate-limits';
import { SessionsService } from './sessions.service';

@UseGuards(ThrottlerGuard)
@Controller('auth')
export class AuthController {
  constructor(
    private readonly accountsService: AccountsService,
    private readonly sessionsService: SessionsService,
  ) {}

  /** Creates a customer. They can log in after opening the emailed link. */
  @Public()
  @LimitEmails()
  @Post('register')
  async register(@Body() dto: RegisterDto): Promise<MessageResponse> {
    await this.accountsService.register(dto);
    return { message: 'Check your email to finish signing up' };
  }

  @Public()
  @LimitEmails()
  @Post('resend-verification')
  async resendVerification(@Body() { email }: EmailDto): Promise<MessageResponse> {
    await this.accountsService.resendVerification(email);
    return { message: 'If this address still needs confirming, a new link is on its way' };
  }

  @Public()
  @Post('verify-email')
  async verifyEmail(@Body() { token }: VerifyEmailDto): Promise<MessageResponse> {
    await this.accountsService.verifyEmail(token);
    return { message: 'Your email address is confirmed' };
  }

  @Public()
  @LimitEmails()
  @Post('forgot-password')
  forgotPassword(@Body() { email }: EmailDto): MessageResponse {
    this.accountsService.requestPasswordReset(email);
    return { message: 'If this address has an account, a link is on its way' };
  }

  /** Also chooses the first password of a new admin or seller. */
  @Public()
  @Post('reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<MessageResponse> {
    await this.accountsService.resetPassword(dto);
    return { message: 'Your password is changed' };
  }

  /** Signs out the user's other devices. This one continues with the new tokens. */
  @Post('change-password')
  changePassword(@Body() dto: ChangePasswordDto, @CurrentUser() user: AuthUser): Promise<TokensResponse> {
    return this.accountsService.changePassword(user, dto);
  }

  @Public()
  @SkipThrottle({ visitor: true })
  @Post('refresh')
  refresh(@Body() { refreshToken }: RefreshTokenDto): Promise<TokensResponse> {
    return this.sessionsService.renew(refreshToken);
  }

  /** Signs out the device that holds this refresh token. */
  @Public()
  @Post('logout')
  async logout(@Body() { refreshToken }: RefreshTokenDto): Promise<MessageResponse> {
    await this.sessionsService.end(refreshToken);
    return { message: 'You are logged out' };
  }
}
