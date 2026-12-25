import { OmitType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import { PagedQueryDto } from '../../../../common/dto/list-query.dto';
import { PageOf } from '../../../../common/dto/page.dto';
import { PublicSeller, toPublicSeller } from '../../../accounts/users/dto/user-response.dto';
import { WithdrawMethod } from '../../withdraw-methods/entities/withdraw-method.entity';
import { Withdraw, WITHDRAW_STATUSES, type WithdrawStatus } from '../entities/withdraw.entity';

export class CreateWithdrawDto {
  @IsString()
  @IsNotEmpty()
  methodSlug: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  amount: number;

  /** Where to send the money. */
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  information?: string;
}

export class DecideWithdrawDto {
  @IsIn(['paid', 'rejected'])
  status: 'paid' | 'rejected';
}

export class WithdrawsQueryDto extends PagedQueryDto {
  @IsOptional()
  @IsIn(WITHDRAW_STATUSES)
  status?: WithdrawStatus;
}

export class WithdrawDetails extends OmitType(Withdraw, ['seller', 'method'] as const) {
  seller: PublicSeller;
  method: WithdrawMethod;
}

export class WithdrawPage extends PageOf(WithdrawDetails) {}

export class SellerBalance {
  /** From completed orders. */
  earned: number;

  /** Already paid out. */
  withdrawn: number;

  /** Asked for, and waiting for an admin. */
  pending: number;

  /** What the seller can still ask for. Negative when an order was declined after its money was paid out. */
  available: number;
}

export function toWithdrawDetails({ seller, method, ...withdraw }: Withdraw): WithdrawDetails {
  return { ...withdraw, method, seller: toPublicSeller(seller) };
}
