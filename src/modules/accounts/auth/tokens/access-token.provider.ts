import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthUser } from '../../../../common/decorators/current-user.decorator';
import { User } from '../../users/entities/user.entity';

/** Signs in requests that carry an access token. */
@Injectable()
export class AccessTokenProvider extends JwtBearerProvider<AuthUser> {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  /** Reads the user on every request, so blocking someone or changing their role applies at once. */
  protected validate({ sub }: JwtClaims): Promise<AuthUser | null> {
    return this.users.findOne({
      select: { id: true, slug: true, email: true, role: true },
      where: { id: sub, status: 'active' },
    });
  }
}
