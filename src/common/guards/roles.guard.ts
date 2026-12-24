import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '../../modules/users/entities/user.entity';
import { ALLOWED_ROLES, IS_PUBLIC } from '../decorators/access.decorators';

/** Checks `@Roles()`. Runs after AuthGuard, which sets the user. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;

    const roles = this.reflector.getAllAndOverride<UserRole[]>(ALLOWED_ROLES, targets);
    return !roles || roles.includes(context.switchToHttp().getRequest().user?.role);
  }
}
