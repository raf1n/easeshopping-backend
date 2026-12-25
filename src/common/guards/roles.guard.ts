import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '../../modules/accounts/users/entities/user.entity';
import { ALLOWED_ROLES, ANY_ROLE } from '../decorators/access.decorators';
import type { AuthUser } from '../decorators/current-user.decorator';

/** Checks `@Roles()`. Runs after AuthenticationGuard, which sets the user. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(ANY_ROLE, targets)) return true;

    const roles = this.reflector.getAllAndOverride<UserRole[]>(ALLOWED_ROLES, targets);
    const { user } = context.switchToHttp().getRequest<{ user?: AuthUser }>();
    return !roles || roles.includes(user?.role);
  }
}
