import { OmitType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDefined,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Email } from '../../../../common/decorators/email.decorator';
import { PagedQueryDto } from '../../../../common/dto/list-query.dto';
import { PageOf } from '../../../../common/dto/page.dto';
import { ShopDto } from '../../../accounts/users/dto/update-user.dto';
import {
  APPLICATION_STATUSES,
  SellerApplication,
  type ApplicationStatus,
} from '../entities/seller-application.entity';

/** A shop needs a name before it can open. */
export class NewShopDto extends OmitType(ShopDto, ['shopName'] as const) {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  shopName: string;
}

export class ApplyAsSellerDto {
  @Email()
  email: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fullName: string;

  @IsString()
  @MaxLength(50)
  phone: string;

  @IsOptional()
  @IsString()
  avatar?: string;

  @IsDefined()
  @ValidateNested()
  @Type(() => NewShopDto)
  shop: NewShopDto;
}

export class DecideApplicationDto {
  @IsIn(['approved', 'rejected'])
  status: 'approved' | 'rejected';
}

export class ApplicationsQueryDto extends PagedQueryDto {
  @IsOptional()
  @IsIn(APPLICATION_STATUSES)
  status?: ApplicationStatus;
}

export class SellerApplicationPage extends PageOf(SellerApplication) {}
