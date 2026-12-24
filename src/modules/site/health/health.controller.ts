import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { DataSource } from 'typeorm';
import { Public } from '../../../common/decorators/access.decorators';

class HealthResponse {
  @ApiProperty({ example: 'ok' })
  status: string;
}

@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly dataSource: DataSource) {}

  /** Answers 503 while the database cannot be reached. */
  @Get()
  async check(): Promise<HealthResponse> {
    try {
      await this.dataSource.query('SELECT 1');
    } catch {
      throw new ServiceUnavailableException('The database cannot be reached');
    }
    return { status: 'ok' };
  }
}
