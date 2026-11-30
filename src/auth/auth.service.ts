
import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';

import { JwtService } from '@nestjs/jwt';
import { hash, compare } from 'bcrypt';
import { randomBytes, createHash } from 'node:crypto';

import { db } from '../prisma/db.js';
import { MailService } from './mail.service.js';

import { OwnerRegisterDto } from './dto/owner-register.dto.js';
import { OwnerLoginDto } from './dto/owner-login.dto.js';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
  ) {}

  // DEVELOPMENT ONLY: OWNER REGISTRATION
  async registerOwner(dto: OwnerRegisterDto) {
    if (process.env.NODE_ENV === 'production') {
      throw new ForbiddenException(
        'Owner registration is disabled in production',
      );
    }

    const existingOwner = await db.orm.public.User
      .where({ role: 'OWNER' })
      .first();

    const existingPhone = await db.orm.public.User
      .where({ phoneNumber: dto.phoneNumber })
      .first();

    const existingEmail = await db.orm.public.User
      .where({ email: dto.email })
      .first();

    if (
      (existingPhone && existingPhone.id !== existingOwner?.id) ||
      (existingEmail && existingEmail.id !== existingOwner?.id)
    ) {
      throw new ConflictException(
        'Email or phone number already exists',
      );
    }

    const hashedPassword = await hash(dto.password, 12);

    // Update existing owner credentials
    if (existingOwner) {
      await db.orm.public.User
        .where({ id: existingOwner.id })
        .update({
          name: dto.name,
          email: dto.email,
          phoneNumber: dto.phoneNumber,
          password: hashedPassword,
          resetTokenHash: null,
          resetTokenExpiry: null,
        });

      const updatedOwner = await db.orm.public.User
        .where({ id: existingOwner.id })
        .first();

      if (!updatedOwner) {
        throw new NotFoundException('Owner not found');
      }

      return {
        message: 'Owner credentials updated successfully',
        data: {
          id: updatedOwner.id,
          name: updatedOwner.name,
          email: updatedOwner.email,
          phoneNumber: updatedOwner.phoneNumber,
          role: updatedOwner.role,
        },
      };
    }

    // Create first owner
    const owner = await db.orm.public.User.create({
      name: dto.name,
      email: dto.email,
      phoneNumber: dto.phoneNumber,
      password: hashedPassword,
      role: 'OWNER',
    });

    return {
      message: 'Owner registered successfully',
      data: {
        id: owner.id,
        name: owner.name,
        email: owner.email,
        phoneNumber: owner.phoneNumber,
        role: owner.role,
      },
    };
  }

  // OWNER LOGIN
  async loginOwner(dto: OwnerLoginDto) {
    const owner = await db.orm.public.User
      .where({
        phoneNumber: dto.phoneNumber,
        role: 'OWNER',
      })
      .first();

    if (
      !owner ||
      !(await compare(dto.password, owner.password))
    ) {
      throw new UnauthorizedException(
        'Invalid phone number or password',
      );
    }

    const accessToken = await this.jwtService.signAsync({
      sub: owner.id,
      phoneNumber: owner.phoneNumber,
      role: owner.role,
    });

    return {
      message: 'Owner login successful',
      accessToken,
      data: {
        id: owner.id,
        name: owner.name,
        email: owner.email,
        phoneNumber: owner.phoneNumber,
        role: owner.role,
      },
    };
  }

  // EMPLOYEE LOGIN
  async loginEmployee(dto: OwnerLoginDto) {
    const employee = await db.orm.public.User
      .where({
        phoneNumber: dto.phoneNumber,
        role: 'EMPLOYEE',
      })
      .first();

    if (
      !employee ||
      !(await compare(dto.password, employee.password))
    ) {
      throw new UnauthorizedException(
        'Invalid phone number or password',
      );
    }

    if (!employee.isActive) {
      throw new ForbiddenException(
        'Your employee account is inactive',
      );
    }

    if (!employee.branchId) {
      throw new ForbiddenException(
        'Employee is not assigned to a branch',
      );
    }

    const branch = await db.orm.public.Branch
      .where({
        id: employee.branchId,
      })
      .first();

    if (!branch || !branch.isActive) {
      throw new ForbiddenException(
        'Your assigned branch is inactive',
      );
    }

    const accessToken = await this.jwtService.signAsync({
      sub: employee.id,
      phoneNumber: employee.phoneNumber,
      role: 'EMPLOYEE',
      branchId: employee.branchId,
    });

    return {
      message: 'Employee login successful',
      accessToken,
      data: {
        id: employee.id,
        name: employee.name,
        phoneNumber: employee.phoneNumber,
        email: employee.email,
        role: employee.role,
        branchId: employee.branchId,
        branch: {
          id: branch.id,
          name: branch.name,
          code: branch.code,
        },
      },
    };
  }

  // OWNER PROFILE
  async getOwnerProfile(ownerId: string) {
    const owner = await db.orm.public.User
      .where({
        id: ownerId,
        role: 'OWNER',
      })
      .first();

    if (!owner) {
      throw new NotFoundException('Owner not found');
    }

    return {
      message: 'Owner profile fetched successfully',
      data: {
        id: owner.id,
        name: owner.name,
        email: owner.email,
        phoneNumber: owner.phoneNumber,
        role: owner.role,
      },
    };
  }

  // EMPLOYEE PROFILE
  async getEmployeeProfile(employeeId: string) {
    this.logger.log('========== EMPLOYEE PROFILE DEBUG ==========');
    this.logger.log(`JWT Employee ID: ${employeeId}`);

    // Step 1: Find employee using ID only
    const employee = await db.orm.public.User
      .where({
        id: employeeId,
      })
      .first();

    // Log safe details only
    this.logger.log(
      `Employee DB Record: ${
        employee
          ? JSON.stringify({
              id: employee.id,
              name: employee.name,
              phoneNumber: employee.phoneNumber,
              role: employee.role,
              branchId: employee.branchId,
              isActive: employee.isActive,
            })
          : 'NOT FOUND'
      }`,
    );

    // Step 2: Check employee existence
    if (!employee) {
      this.logger.error('Employee record not found');

      throw new NotFoundException(
        'Employee not found',
      );
    }

    // Step 3: Check employee role
    this.logger.log(`Employee Role: ${employee.role}`);

    if (employee.role !== 'EMPLOYEE') {
      this.logger.error('Invalid employee role');

      throw new ForbiddenException(
        'Invalid employee role',
      );
    }

    // Step 4: Check employee status
    this.logger.log(`Employee Active: ${employee.isActive}`);

    if (!employee.isActive) {
      throw new ForbiddenException(
        'Your employee account is inactive',
      );
    }

    // Step 5: Check branch assignment
    this.logger.log(
      `Employee Branch ID: ${employee.branchId}`,
    );

    if (!employee.branchId) {
      throw new ForbiddenException(
        'Employee is not assigned to a branch',
      );
    }

    // Step 6: Find assigned branch
    const branch = await db.orm.public.Branch
      .where({
        id: employee.branchId,
      })
      .first();

    this.logger.log(
      `Branch Record: ${
        branch
          ? JSON.stringify({
              id: branch.id,
              name: branch.name,
              code: branch.code,
              isActive: branch.isActive,
            })
          : 'NOT FOUND'
      }`,
    );

    if (!branch || !branch.isActive) {
      throw new ForbiddenException(
        'Your assigned branch is inactive',
      );
    }

    this.logger.log('EMPLOYEE PROFILE SUCCESS');
    this.logger.log('==========================================');

    // Step 7: Return employee profile
    return {
      message: 'Employee profile fetched successfully',
      data: {
        id: employee.id,
        name: employee.name,
        email: employee.email,
        phoneNumber: employee.phoneNumber,
        role: employee.role,
        branchId: employee.branchId,

        branch: {
          id: branch.id,
          name: branch.name,
          code: branch.code,
          phoneNumber: branch.phoneNumber,
          email: branch.email,
          address: branch.address,
        },
      },
    };
  }

  // FORGOT PASSWORD
  async forgotOwnerPassword(email: string) {
    const genericResponse = {
      message:
        'If an owner account exists with this email, a password reset link will be sent.',
    };

    const owner = await db.orm.public.User
      .where({
        email,
        role: 'OWNER',
      })
      .first();

    if (!owner) {
      return genericResponse;
    }

    const rawToken = randomBytes(32).toString('hex');

    const tokenHash = createHash('sha256')
      .update(rawToken)
      .digest('hex');

    const expiry = new Date(
      Date.now() + 15 * 60 * 1000,
    );

    await db.orm.public.User
      .where({ id: owner.id })
      .update({
        resetTokenHash: tokenHash,
        resetTokenExpiry: expiry,
      });

    const frontendUrl = process.env.FRONTEND_URL;

    if (!frontendUrl) {
      this.logger.error(
        'FRONTEND_URL is not configured',
      );

      return genericResponse;
    }

    const resetUrl =
      `${frontendUrl}/reset-password?token=${rawToken}`;

    try {
      await this.mailService.sendPasswordResetEmail(
        owner.email!,
        resetUrl,
      );
    } catch (error) {
      this.logger.error(
        'Password reset email delivery failed',
      );
    }

    return genericResponse;
  }

  // RESET PASSWORD
  async resetOwnerPassword(
    token: string,
    newPassword: string,
  ) {
    const tokenHash = createHash('sha256')
      .update(token)
      .digest('hex');

    const owner = await db.orm.public.User
      .where({
        resetTokenHash: tokenHash,
        role: 'OWNER',
      })
      .first();

    if (!owner || !owner.resetTokenExpiry) {
      throw new BadRequestException(
        'Invalid or expired password reset link',
      );
    }

    if (
      new Date(owner.resetTokenExpiry).getTime() <=
      Date.now()
    ) {
      throw new BadRequestException(
        'Invalid or expired password reset link',
      );
    }

    const hashedPassword = await hash(
      newPassword,
      12,
    );

    await db.orm.public.User
      .where({ id: owner.id })
      .update({
        password: hashedPassword,
        resetTokenHash: null,
        resetTokenExpiry: null,
      });

    return {
      message: 'Password reset successfully. Please login.',
    };
  }
}
