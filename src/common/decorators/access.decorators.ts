import { Authenticate, Public as SkipAuthentication } from '@nestjs/authentication';
import { applyDecorators, SetMetadata } from '@nestjs/common';
import type { UserRole } from '../../modules/accounts/users/entities/user.entity';

export const ANY_ROLE = 'anyRole';
export const ALLOWED_ROLES = 'allowedRoles';

/** Lets anyone use the route, without looking at who they are. Every other route needs a login. */
export const Public = () => applyDecorators(SkipAuthentication(), SetMetadata(ANY_ROLE, true));

/** Lets anyone use the route, and tells it who is signed in, if anyone. */
export const OptionalAuth = () =>
  applyDecorators(Authenticate({ optional: true }), SetMetadata(ANY_ROLE, true));

/** Limits the route to these roles. */
export const Roles = (...roles: UserRole[]) => SetMetadata(ALLOWED_ROLES, roles);
