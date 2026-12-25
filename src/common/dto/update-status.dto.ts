import { IsIn } from 'class-validator';
import { STATUSES, type Status } from '../status';

export class UpdateStatusDto {
  @IsIn(STATUSES)
  status: Status;
}
