import type { User } from '../../modules/accounts/users/entities/user.entity';

export type AuthUser = Pick<User, 'id' | 'slug' | 'email' | 'role'>;

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
  }
}

/** The signed-in user, or null on routes that allow anyone. */
export { CurrentUser } from '@nestjs/authentication';
