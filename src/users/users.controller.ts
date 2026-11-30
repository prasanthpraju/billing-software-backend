
import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  ForbiddenException,
} from '@nestjs/common';

import type { Request } from 'express';

import { AuthGuard } from '../auth/auth.guard.js';
import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';

interface AuthenticatedRequest extends Request {
  user: {
    sub: string;
    phoneNumber: string;
    role: string;
  };
}

@Controller('users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
  ) {}

  // OWNER ONLY: CREATE MANAGER / EMPLOYEE
  @Post()
  async create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateUserDto,
  ) {
    if (req.user?.role !== 'OWNER') {
      throw new ForbiddenException(
        'Only the owner can create users',
      );
    }

    return this.usersService.create(dto);
  }
}
