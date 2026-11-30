
import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import { hash } from 'bcrypt';
import { db } from '../prisma/db.js';
import { CreateUserDto } from './dto/create-user.dto.js';

@Injectable()
export class UsersService {
  // CREATE MANAGER / EMPLOYEE
  async create(dto: CreateUserDto) {
    // Verify branch
    const branch = await db.orm.public.Branch
      .where({ id: dto.branchId })
      .first();

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    if (!branch.isActive) {
      throw new BadRequestException(
        'Cannot create users for an inactive branch',
      );
    }

    // Check duplicate phone number
    const existingPhone = await db.orm.public.User
      .where({ phoneNumber: dto.phoneNumber })
      .first();

    if (existingPhone) {
      throw new ConflictException(
        'Phone number already exists',
      );
    }

    // Check duplicate email when provided
    const email = dto.email?.trim().toLowerCase() || null;

    if (email) {
      const existingEmail = await db.orm.public.User
        .where({ email })
        .first();

      if (existingEmail) {
        throw new ConflictException(
          'Email already exists',
        );
      }
    }

    // Hash password
    const hashedPassword = await hash(dto.password, 12);

    // Create user
    const user = await db.orm.public.User.create({
      name: dto.name.trim(),
      phoneNumber: dto.phoneNumber,
      email,
      password: hashedPassword,
      role: 'EMPLOYEE',
      branchId: dto.branchId,
      isActive: true,
    });

    return {
      message: 'Employee account created successfully',
      data: {
        id: user.id,
        name: user.name,
        phoneNumber: user.phoneNumber,
        email: user.email,
        role: user.role,
        branchId: user.branchId,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    };
  }
}
