import { AuthenticationGuard, AuthenticationModule } from '@nestjs/authentication';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RolesGuard } from '../../common/guards/roles.guard';
import type { Env } from '../../config/env';
import { MailModule } from '../mail/mail.module';
import { User } from '../users/entities/user.entity';
import { AccountsService } from './accounts.service';
import { AuthController } from './auth.controller';
import { EmailVerificationMailer } from './email-verification.mailer';
import { Password } from './entities/password.entity';
import { JwtAuthProvider } from './jwt-auth.provider';
import { LoginController } from './login.controller';
import { PasswordResetMailer } from './password-reset.mailer';
import { PasswordsService } from './passwords.service';
import { rateLimits } from './rate-limits';
import { SessionsService } from './sessions.service';
import { TokenStore } from './token.store';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Password]),
    MailModule,
    ThrottlerModule.forRoot(rateLimits),
    AuthenticationModule.forRootAsync({
      // Listed below instead, so that it runs before RolesGuard.
      globalGuard: false,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const apiUrl = config.get('API_URL', { infer: true });
        const frontendUrl = config.get('FRONTEND_URL', { infer: true });
        return {
          accessToken: {
            key: config.get('JWT_SECRET_KEY', { infer: true }),
            issuer: apiUrl,
            audience: apiUrl,
            ttl: '15m',
          },
          emailVerification: { url: new URL('/verify-email', frontendUrl).href, ttl: '24h' },
          passwordReset: { url: new URL('/reset-password', frontendUrl).href, ttl: '1h' },
          // For cookie sessions, which this app never creates. TokenStore keeps everything else.
          allowInMemoryStorage: true,
        };
      },
    }),
  ],
  controllers: [LoginController, AuthController],
  providers: [
    AccountsService,
    SessionsService,
    PasswordsService,
    TokenStore,
    JwtAuthProvider,
    EmailVerificationMailer,
    PasswordResetMailer,
    // Global guards run in this order.
    { provide: APP_GUARD, useClass: AuthenticationGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}
