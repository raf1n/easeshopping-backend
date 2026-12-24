import { IsOptional, IsString, MaxLength } from 'class-validator';
import { UserAddress, type UserRole } from '../../users/entities/user.entity';

export class LoginDto {
  /** The Firebase ID token. */
  @IsString()
  @MaxLength(5000)
  token: string;

  /** Used only when this login creates the account. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  fullName?: string;

  /** Used only when this login creates the account. */
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  avatar?: string;
}

export class LoginResponse {
  /** Null when the user was not signed in. */
  access_token: string | null;
  slug: string | null;
  /** Set even when the user belongs on the other login page. */
  role: UserRole | null;
  userId?: string;
  email?: string;
  fullName?: string;
  avatar?: string;
  phone?: string;
  address?: UserAddress;
}
