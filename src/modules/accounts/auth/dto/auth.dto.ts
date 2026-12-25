import { applyDecorators } from '@nestjs/common';
import { IsString, Length, MaxLength } from 'class-validator';
import { MessageResponse } from '../../../../common/dto/message-response.dto';
import { Email } from '../../../../common/decorators/email.decorator';
import { UserAddress, type UserRole } from '../../users/entities/user.entity';

export const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

/** A password that is being chosen. */
const NewPassword = () => applyDecorators(IsString(), Length(MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH));

export class EmailDto {
  @Email()
  email: string;
}

export class RegisterDto extends EmailDto {
  @IsString()
  @Length(1, 100)
  fullName: string;

  @NewPassword()
  password: string;
}

export class LoginDto extends EmailDto {
  @IsString()
  @MaxLength(MAX_PASSWORD_LENGTH)
  password: string;
}

export class VerifyEmailDto {
  /** The `token` in the emailed link. */
  @IsString()
  @MaxLength(200)
  token: string;
}

export class ResetPasswordDto extends VerifyEmailDto {
  @NewPassword()
  password: string;
}

export class ChangePasswordDto {
  @IsString()
  @MaxLength(MAX_PASSWORD_LENGTH)
  currentPassword: string;

  @NewPassword()
  newPassword: string;
}

export class RefreshTokenDto {
  @IsString()
  @MaxLength(200)
  refreshToken: string;
}

export class TokensResponse {
  /** Goes in the `Authorization: Bearer` header. Works for 15 minutes. */
  accessToken: string;
  /** Gets the next pair of tokens from `/auth/refresh`. Works once. */
  refreshToken: string;
}

export class LoginResponse extends TokensResponse {
  userId: string;
  slug: string;
  role: UserRole;
  email: string;
  fullName?: string;
  avatar?: string;
  phone?: string;
  address?: UserAddress;
}

export class VerifyEmailResponse extends MessageResponse {
  /** Signs the customer in. Left out for staff and for accounts that are not active. */
  session?: LoginResponse;
}
