import { IsIn, IsOptional } from 'class-validator';
import { ListQueryDto } from '../../../common/dto/list-query.dto';
import { ACCOUNT_STATUSES } from './update-user.dto';

export class UserQueryDto extends ListQueryDto {
  @IsOptional()
  @IsIn(ACCOUNT_STATUSES)
  status?: string;
}
