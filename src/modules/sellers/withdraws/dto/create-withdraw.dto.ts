import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateWithdrawDto {
  /** The slug of a withdraw method. */
  @IsString()
  @IsNotEmpty()
  method: string;

  @Type(() => Number)
  @IsNumber()
  amount: number;

  /** Where to send the money. */
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  information?: string;
}
