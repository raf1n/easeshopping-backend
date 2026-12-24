import { IsIn } from 'class-validator';
import { STATUSES } from '../status';

export class UpdateStatusDto {
  @IsIn(STATUSES)
  status: string;
}
