import { PartialType } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { STATUSES, type Status } from '../../../../common/status';

export class CreateAdvertisementDto {
  /** The banner's place on the site, such as "Slider Banner One". */
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  adName: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  adImage?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  titleOne?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  titleTwo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  badge?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  categoryLink?: string;

  @IsOptional()
  @IsIn(STATUSES)
  status?: Status;
}

export class UpdateAdvertisementDto extends PartialType(CreateAdvertisementDto, {
  skipNullProperties: false,
}) {}
