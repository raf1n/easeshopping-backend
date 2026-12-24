import { Type } from 'class-transformer';
import { IsEmail, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { ShopDto } from './update-user.dto';

export class CreateAdminDto {
  @IsEmail()
  email: string;

  @IsString()
  @MaxLength(100)
  fullName: string;

  @IsOptional()
  @IsString()
  avatar?: string;
}

export class SellerApplicationDto extends CreateAdminDto {
  @IsString()
  @MaxLength(50)
  phone: string;

  @ValidateNested()
  @Type(() => ShopDto)
  shop: ShopDto;
}
