import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '../../modules/users/entities/user.entity';

export const IS_PUBLIC = 'isPublic';
export const ALLOWED_ROLES = 'allowedRoles';

/** Lets anyone use the route. Every other route needs a login. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Limits the route to these roles. */
export const Roles = (...roles: UserRole[]) => SetMetadata(ALLOWED_ROLES, roles);
