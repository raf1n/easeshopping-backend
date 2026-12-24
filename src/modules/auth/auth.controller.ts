import { Body, Controller, Post } from '@nestjs/common';
import { Public } from '../../common/decorators/access.decorators';
import { AuthService } from './auth.service';
import { LoginDto, LoginResponse } from './dto/login.dto';

@Public()
@Controller('users')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  loginCustomer(@Body() dto: LoginDto): Promise<LoginResponse> {
    return this.authService.loginCustomer(dto);
  }

  @Post('seller/login')
  loginStaff(@Body() dto: LoginDto): Promise<LoginResponse> {
    return this.authService.loginStaff(dto);
  }
}
