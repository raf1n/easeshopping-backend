import { AuthenticationError, TokenService } from '@nestjs/authentication';
import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, type UserRole } from '../users/entities/user.entity';
import type { LoginDto, LoginResponse, TokensResponse } from './dto/auth.dto';
import { PasswordsService } from './passwords.service';

@Injectable()
export class SessionsService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly passwords: PasswordsService,
    private readonly tokens: TokenService,
  ) {}

  /** Signs in users who have one of these roles. Says why it refuses only to people who know the password. */
  async login({ email, password }: LoginDto, roles: UserRole[]): Promise<LoginResponse> {
    const user = await this.users.findOneBy({ email });
    const isCorrect = await this.passwords.isCorrect(user?.id, password);
    if (!user || !isCorrect) throw new UnauthorizedException('Wrong email or password');

    if (!roles.includes(user.role)) throw new ForbiddenException(`Log in on the ${user.role} login page`);
    if (!user.emailVerified) throw new ForbiddenException('Confirm your email address first');
    if (user.status !== 'active') throw new ForbiddenException('This account is not active');

    const { id: userId, slug, role, fullName, avatar, phone, address } = user;
    const tokens = await this.start(userId);
    return { ...tokens, userId, slug, role, email: user.email, fullName, avatar, phone, address };
  }

  async start(userId: string): Promise<TokensResponse> {
    const { accessToken, refreshToken } = await this.tokens.issue(userId);
    return { accessToken, refreshToken };
  }

  async renew(token: string): Promise<TokensResponse> {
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

  async end(refreshToken: string): Promise<void> {
    await this.tokens.revoke(refreshToken);
  }

  private async assertActive(id: string): Promise<void> {
    if (!(await this.users.existsBy({ id, status: 'active' })))
      throw new UnauthorizedException('Log in again');
  }
}
