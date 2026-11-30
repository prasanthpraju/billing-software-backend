
import {
  Body,
  Controller,
  Post,
  Get,
  UseGuards,
  Req,
} from '@nestjs/common';

import { AuthService } from './auth.service.js';
import { AuthGuard } from './auth.guard.js';
import type { AuthenticatedRequest } from './auth.guard.js';

import { OwnerRegisterDto } from './dto/owner-register.dto.js';
import { OwnerLoginDto } from './dto/owner-login.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
  ) {}

  // DEVELOPMENT: Owner registration
  @Post('owner/register')
  registerOwner(@Body() dto: OwnerRegisterDto) {
    return this.authService.registerOwner(dto);
  }

  // PUBLIC: Owner login
  @Post('owner/login')
  loginOwner(@Body() dto: OwnerLoginDto) {
    return this.authService.loginOwner(dto);
  }

  // PUBLIC: Employee login
  @Post('employee/login')
  loginEmployee(@Body() dto: OwnerLoginDto) {
    return this.authService.loginEmployee(dto);
  }

  // PUBLIC: Forgot password
  @Post('owner/forgot-password')
  forgotOwnerPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotOwnerPassword(dto.email);
  }

  // PUBLIC: Reset password
  @Post('owner/reset-password')
  resetOwnerPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetOwnerPassword(
      dto.token,
      dto.newPassword,
    );
  }

  // PRIVATE: Owner profile
  @Get('owner/profile')
  @UseGuards(AuthGuard)
  getOwnerProfile(@Req() req: AuthenticatedRequest) {
    return this.authService.getOwnerProfile(
      req.user!.sub,
    );
  }

  // PRIVATE: Employee profile
  @Get('employee/profile')
  @UseGuards(AuthGuard)
  getEmployeeProfile(@Req() req: AuthenticatedRequest) {
    return this.authService.getEmployeeProfile(
      req.user!.sub,
    );
  }
}
