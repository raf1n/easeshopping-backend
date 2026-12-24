import { Type } from 'class-transformer';
import { IsArray, IsIn, IsObject, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { Shop, SocialLink } from '../entities/user.entity';

export const ACCOUNT_STATUSES = ['active', 'inactive'] as const;

export class ShopDto implements Omit<Shop, 'rating'> {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  shop_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  shop_address?: string;

  @IsOptional()
  @IsString()
  shop_logo?: string;

  @IsOptional()
  @IsString()
  shop_cover?: string;

  @IsOptional()
  @IsString()
  opens_at?: string;

  @IsOptional()
  @IsString()
  close_at?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  greetings_message?: string;

  @IsOptional()
  @IsArray()
  @IsObject({ each: true })
  social?: SocialLink[];

  @IsOptional()
  @IsString()
  seo_title?: string;

  @IsOptional()
  @IsString()
  seo_des?: string;
}

/** What users may change about themselves. */
export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  fullName?: string;

  @IsOptional()
  @IsString()
  avatar?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  phone?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => ShopDto)
  shop?: ShopDto;
}

/** The storefront's personal information form. */
export class UpdatePersonalInfoDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsOptional()
  @IsString()
  avatar?: string;

  @IsString()
  @MaxLength(50)
  phone: string;

  @IsString()
  @MaxLength(50)
  country: string;

  @IsString()
  @MaxLength(50)
  state: string;

  @IsString()
  @MaxLength(50)
  city: string;

  @IsString()
  @MaxLength(200)
  address: string;
}

export class UpdateSellerStatusDto {
  @IsIn(ACCOUNT_STATUSES)
  status: string;
}

/** What admins may change about any account. */
export class UpdateAccountDto {
  @IsOptional()
  @IsIn(ACCOUNT_STATUSES)
  status?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  fullName?: string;

  @IsOptional()
  @IsString()
  avatar?: string;
}
