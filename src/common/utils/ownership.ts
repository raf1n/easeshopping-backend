import { ForbiddenException } from '@nestjs/common';
import type { AuthUser } from '../decorators/current-user.decorator';

/** Allows admins, and the user who has the given slug or email. */
export function assertSelfOrAdmin(user: AuthUser, owner: { slug?: string; email?: string }): void {
  const isSelf =
    (owner.slug !== undefined && owner.slug === user.slug) ||
    (owner.email !== undefined && owner.email.toLowerCase() === user.email);
  if (!isSelf && user.role !== 'admin') throw new ForbiddenException();
}
