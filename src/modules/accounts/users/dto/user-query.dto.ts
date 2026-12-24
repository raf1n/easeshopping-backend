import { IsIn, IsOptional } from 'class-validator';
import { Email } from '../../../../common/decorators/email.decorator';
import { PagedQueryDto } from '../../../../common/dto/list-query.dto';
import { STATUSES, type Status } from '../../../../common/status';

export class EmailQueryDto {
  @Email()
  email: string;
}

export class UserQueryDto extends PagedQueryDto {
  @IsOptional()
  @IsIn(STATUSES)
  status?: Status;
}
