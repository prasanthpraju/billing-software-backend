
import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

export interface JwtPayload {
  sub: string;
  phoneNumber: string;
  role: 'OWNER' | 'EMPLOYEE';
  branchId?: string;
}

export type AuthenticatedRequest = Request & {
  user?: JwtPayload;
};

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
  ) {}

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
    const request =
      context.switchToHttp().getRequest<AuthenticatedRequest>();

    const authHeader = request.headers.authorization;

    if (
      !authHeader ||
      !authHeader.startsWith('Bearer ')
    ) {
      throw new UnauthorizedException(
        'Access token is required',
      );
    }

    const token = authHeader.substring(7);

    try {
      const payload =
        await this.jwtService.verifyAsync<JwtPayload>(token);

      if (
        payload.role !== 'OWNER' &&
        payload.role !== 'EMPLOYEE'
      ) {
        throw new UnauthorizedException(
          'Invalid user role',
        );
      }

      request.user = payload;

      return true;
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired access token',
      );
    }
  }
}
