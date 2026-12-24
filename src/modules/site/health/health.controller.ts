import { Controller, Get } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { Public } from '../../../common/decorators/access.decorators';

class HealthResponse {
  @ApiProperty({ example: 'ok' })
  status: string;
}

@Public()
@Controller('health')
export class HealthController {
  @Get()
  check(): HealthResponse {
    return { status: 'ok' };
  }
}
