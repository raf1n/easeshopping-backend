import { IsOptional, IsString, MaxLength } from 'class-validator';

/** The storefront's address form, used to add and to change an address. */
export class AddressDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  /** The contact email for deliveries. It can differ from the account's email. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  country?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  division?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  district?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  thana?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string;
}
