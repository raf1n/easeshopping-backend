import { IsOptional, IsString, MaxLength } from 'class-validator';
import { Email } from '../../../../common/decorators/email.decorator';

export class CreateAdminDto {
  @Email()
  email: string;

  @IsString()
  @MaxLength(100)
  fullName: string;

  @IsOptional()
  @IsString()
  avatar?: string;
}
