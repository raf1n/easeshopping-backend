import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Public } from '../../common/decorators/access.decorators';
import { LoginDto, LoginResponse } from './dto/auth.dto';
import { SessionsService } from './sessions.service';

@Public()
@UseGuards(ThrottlerGuard)
@Controller('users')
export class LoginController {
  constructor(private readonly sessionsService: SessionsService) {}

  @Post('login')
  loginCustomer(@Body() dto: LoginDto): Promise<LoginResponse> {
    return this.sessionsService.login(dto, ['buyer']);
  }

  @Post('seller/login')
  loginStaff(@Body() dto: LoginDto): Promise<LoginResponse> {
    return this.sessionsService.login(dto, ['seller', 'admin']);
  }
}
