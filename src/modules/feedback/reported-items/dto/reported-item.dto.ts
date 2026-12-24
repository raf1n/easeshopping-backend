import { OmitType } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { PageOf } from '../../../../common/dto/page.dto';
import { Product } from '../../../catalog/products/entities/product.entity';
import { ReviewerContact } from '../../../accounts/users/dto/user-response.dto';
import { ReportedItem } from '../entities/reported-item.entity';

export class CreateReportedItemDto {
  @IsString()
  @IsNotEmpty()
  productSlug: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @IsString()
  @MaxLength(2000)
  note: string;
}

export class ReportedItemDetails extends OmitType(ReportedItem, ['reportedProducts', 'user'] as const) {
  reportedProducts: Product;
  user: ReviewerContact;
}

export class ReportedItemPage extends PageOf(ReportedItemDetails) {}
