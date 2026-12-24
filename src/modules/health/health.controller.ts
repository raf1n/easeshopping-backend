import { Controller, Get } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

class HealthResponse {
  @ApiProperty({ example: 'ok' })
  status: string;
}

@Controller('health')
export class HealthController {
  @Get()
  check(): HealthResponse {
    return { status: 'ok' };
  }
}
