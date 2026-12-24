import { Type } from 'class-transformer';
import { IsArray, IsIn, IsObject, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { STATUSES } from '../../../common/status';
import { Shop, SocialLink } from '../entities/user.entity';

export class ShopDto implements Omit<Shop, 'rating'> {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  shopName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  shopAddress?: string;

  @IsOptional()
  @IsString()
  shopLogo?: string;

  @IsOptional()
  @IsString()
  shopCover?: string;

  @IsOptional()
  @IsString()
  opensAt?: string;

  @IsOptional()
  @IsString()
  closeAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  greetingsMessage?: string;

  @IsOptional()
  @IsArray()
  @IsObject({ each: true })
  social?: SocialLink[];

  @IsOptional()
  @IsString()
  seoTitle?: string;

  @IsOptional()
  @IsString()
  seoDes?: string;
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
  @IsIn(STATUSES)
  status: string;
}

/** What admins may change about any account. */
export class UpdateAccountDto {
  @IsOptional()
  @IsIn(STATUSES)
  status?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  fullName?: string;

  @IsOptional()
  @IsString()
  avatar?: string;
}
