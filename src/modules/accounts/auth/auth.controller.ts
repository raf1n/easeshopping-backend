import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Public } from '../../../common/decorators/access.decorators';
import { CurrentUser, type AuthUser } from '../../../common/decorators/current-user.decorator';
import { MessageResponse } from '../../../common/dto/message-response.dto';
import { AuthService } from './auth.service';
import {
  ChangePasswordDto,
  EmailDto,
  LoginDto,
  LoginResponse,
  RefreshTokenDto,
  RegisterDto,
  ResetPasswordDto,
  TokensResponse,
  VerifyEmailDto,
} from './dto/auth.dto';
import { LimitEmails, LimitRefreshes } from './rate-limits';

@UseGuards(ThrottlerGuard)
@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /** Creates a customer. They can log in after opening the emailed link. */
  @Public()
  @LimitEmails()
  @Post('auth/register')
  async register(@Body() dto: RegisterDto): Promise<MessageResponse> {
    await this.authService.register(dto);
    return { message: 'Check your email to finish signing up' };
  }

  @Public()
  @LimitEmails()
  @Post('auth/resend-verification')
  async resendVerification(@Body() { email }: EmailDto): Promise<MessageResponse> {
    await this.authService.resendVerification(email);
    return { message: 'If this address still needs confirming, a new link is on its way' };
  }

  @Public()
  @Post('auth/verify-email')
  async verifyEmail(@Body() { token }: VerifyEmailDto): Promise<MessageResponse> {
    await this.authService.verifyEmail(token);
    return { message: 'Your email address is confirmed' };
  }

  @Public()
  @Post('users/login')
  loginCustomer(@Body() dto: LoginDto): Promise<LoginResponse> {
    return this.authService.login(dto, ['buyer']);
  }

  @Public()
  @Post('users/seller/login')
  loginStaff(@Body() dto: LoginDto): Promise<LoginResponse> {
    return this.authService.login(dto, ['seller', 'admin']);
  }

  @Public()
  @LimitRefreshes()
  @Post('auth/refresh')
  refresh(@Body() { refreshToken }: RefreshTokenDto): Promise<TokensResponse> {
    return this.authService.refresh(refreshToken);
  }

  /** Signs out the device that holds this refresh token. */
  @Public()
  @LimitRefreshes()
  @Post('auth/logout')
  async logout(@Body() { refreshToken }: RefreshTokenDto): Promise<MessageResponse> {
    await this.authService.logout(refreshToken);
    return { message: 'You are logged out' };
  }

  @Public()
  @LimitEmails()
  @Post('auth/forgot-password')
  forgotPassword(@Body() { email }: EmailDto): MessageResponse {
    this.authService.requestPasswordLink(email);
    return { message: 'If this address has an account, a link is on its way' };
  }

  /** Also chooses the first password of a new admin or seller. */
  @Public()
  @Post('auth/reset-password')
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<MessageResponse> {
    await this.authService.resetPassword(dto);
    return { message: 'Your password is changed' };
  }

  /** Signs out the user's other devices. This one continues with the new tokens. */
  @Post('auth/change-password')
  changePassword(@Body() dto: ChangePasswordDto, @CurrentUser() user: AuthUser): Promise<TokensResponse> {
    return this.authService.changePassword(user, dto);
  }
}
