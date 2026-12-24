import { IsIn, IsOptional } from 'class-validator';
import { ListQueryDto } from '../../../common/dto/list-query.dto';
import { STATUSES } from '../../../common/status';

export class UserQueryDto extends ListQueryDto {
  @IsOptional()
  @IsIn(STATUSES)
  status?: string;
}
