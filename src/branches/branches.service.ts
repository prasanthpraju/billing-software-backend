import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';

import { db } from '../prisma/db.js';
import { UsersService } from '../users/users.service.js';

import { CreateBranchDto } from './dto/create-branch.dto.js';
import { UpdateBranchDto } from './dto/update-branch.dto.js';
import { CreateBranchEmployeeDto } from './dto/create-branch-employee.dto.js';
import { UpdateBranchEmployeeDto } from './dto/update-branch-employee.dto.js';
@Injectable()
export class BranchesService {
  constructor(private readonly usersService: UsersService) {}

  // CREATE BRANCH
  async create(dto: CreateBranchDto) {
    const code = dto.code.trim().toUpperCase();

    const existingBranch = await db.orm.public.Branch.where({ code }).first();

    if (existingBranch) {
      throw new ConflictException('Branch code already exists');
    }

    const branch = await db.orm.public.Branch.create({
      name: dto.name.trim(),
      code,
      phoneNumber: dto.phoneNumber?.trim() || null,
      email: dto.email?.trim().toLowerCase() || null,
      address: dto.address?.trim() || null,
      isActive: true,
    });

    return {
      message: 'Branch created successfully',
      data: branch,
    };
  }

  // UPDATE EMPLOYEE
  async updateBranchEmployee(
    branchId: string,
    employeeId: string,
    dto: UpdateBranchEmployeeDto,
  ) {
    // Check branch
    const branch = await db.orm.public.Branch.where({ id: branchId }).first();

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    // Check employee belongs to this branch
    const employee = await db.orm.public.User.where({
      id: employeeId,
      branchId,
      role: 'EMPLOYEE',
    }).first();

    if (!employee) {
      throw new NotFoundException('Employee not found in this branch');
    }

    const updateData: Record<string, unknown> = {};

    if (dto.name !== undefined) {
      if (!dto.name.trim()) {
        throw new BadRequestException('Employee name cannot be empty');
      }

      updateData.name = dto.name.trim();
    }

    if (dto.phoneNumber !== undefined) {
      const existingPhone = await db.orm.public.User.where({
        phoneNumber: dto.phoneNumber,
      }).first();

      if (existingPhone && existingPhone.id !== employeeId) {
        throw new ConflictException('Phone number already exists');
      }

      updateData.phoneNumber = dto.phoneNumber;
    }

    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase() || null;

      if (email) {
        const existingEmail = await db.orm.public.User.where({ email }).first();

        if (existingEmail && existingEmail.id !== employeeId) {
          throw new ConflictException('Email already exists');
        }
      }

      updateData.email = email;
    }

    if (Object.keys(updateData).length === 0) {
      throw new BadRequestException('No valid fields provided for update');
    }

    await db.orm.public.User.where({
      id: employeeId,
      branchId,
      role: 'EMPLOYEE',
    }).update(updateData);

    const updatedEmployee = await db.orm.public.User.where({
      id: employeeId,
    }).first();

    return {
      message: 'Employee updated successfully',
      data: {
        id: updatedEmployee!.id,
        name: updatedEmployee!.name,
        phoneNumber: updatedEmployee!.phoneNumber,
        email: updatedEmployee!.email,
        role: updatedEmployee!.role,
        branchId: updatedEmployee!.branchId,
        isActive: updatedEmployee!.isActive,
        createdAt: updatedEmployee!.createdAt,
      },
    };
  }

  // GET ALL BRANCHES
  async findAll() {
    const branches = await db.orm.public.Branch.all();

    return {
      message: 'Branches fetched successfully',
      data: branches,
    };
  }

  // GET SINGLE BRANCH
  async findOne(id: string) {
    const branch = await db.orm.public.Branch.where({ id }).first();

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return {
      message: 'Branch fetched successfully',
      data: branch,
    };
  }

  // CREATE EMPLOYEE INSIDE BRANCH
  async createEmployee(branchId: string, dto: CreateBranchEmployeeDto) {
    const branch = await db.orm.public.Branch.where({ id: branchId }).first();

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    if (!branch.isActive) {
      throw new ForbiddenException(
        'Cannot create employees in an inactive branch',
      );
    }

    const result = await this.usersService.create({
      name: dto.name,
      phoneNumber: dto.phoneNumber,
      email: dto.email,
      password: dto.password,
      branchId,
    });

    return {
      message: 'Employee created successfully',
      data: {
        ...result.data,
        branch: {
          id: branch.id,
          name: branch.name,
          code: branch.code,
        },
      },
    };
  }

  // GET ALL EMPLOYEES OF A BRANCH
  async findBranchEmployees(branchId: string) {
    const branch = await db.orm.public.Branch.where({ id: branchId }).first();

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    const employees = await db.orm.public.User.where({
      branchId,
      role: 'EMPLOYEE',
    }).all();

    return {
      message: 'Branch employees fetched successfully',
      data: {
        branch: {
          id: branch.id,
          name: branch.name,
          code: branch.code,
          isActive: branch.isActive,
        },
        employees: employees.map((employee) => ({
          id: employee.id,
          name: employee.name,
          phoneNumber: employee.phoneNumber,
          email: employee.email,
          role: employee.role,
          branchId: employee.branchId,
          isActive: employee.isActive,
          createdAt: employee.createdAt,
        })),
        totalEmployees: employees.length,
      },
    };
  }

  // UPDATE BRANCH
  async update(id: string, dto: UpdateBranchDto) {
    const branch = await db.orm.public.Branch.where({ id }).first();

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    const updateData: Record<string, unknown> = {};

    if (dto.name !== undefined) {
      if (!dto.name.trim()) {
        throw new BadRequestException('Branch name cannot be empty');
      }

      updateData.name = dto.name.trim();
    }

    if (dto.phoneNumber !== undefined) {
      updateData.phoneNumber = dto.phoneNumber.trim() || null;
    }

    if (dto.email !== undefined) {
      updateData.email = dto.email.trim().toLowerCase() || null;
    }

    if (dto.address !== undefined) {
      updateData.address = dto.address.trim() || null;
    }

    if (dto.isActive !== undefined) {
      updateData.isActive = dto.isActive;
    }

    if (Object.keys(updateData).length === 0) {
      throw new BadRequestException('No valid fields provided for update');
    }

    await db.orm.public.Branch.where({ id }).update(updateData);

    const updatedBranch = await db.orm.public.Branch.where({ id }).first();

    return {
      message: 'Branch updated successfully',
      data: updatedBranch,
    };
  }

  // ACTIVATE / DEACTIVATE BRANCH
  async updateStatus(id: string, isActive: boolean) {
    const branch = await db.orm.public.Branch.where({ id }).first();

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    await db.orm.public.Branch.where({ id }).update({ isActive });

    return {
      message: isActive
        ? 'Branch activated successfully'
        : 'Branch deactivated successfully',
    };
  }
}
