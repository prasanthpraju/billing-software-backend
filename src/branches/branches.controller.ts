import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  UseGuards,
  ForbiddenException,
  Req,
} from '@nestjs/common';

import type { Request } from 'express';

import { AuthGuard } from '../auth/auth.guard.js';

import { BranchesService } from './branches.service.js';
import { CreateBranchDto } from './dto/create-branch.dto.js';
import { UpdateBranchDto } from './dto/update-branch.dto.js';
import { CreateBranchEmployeeDto } from './dto/create-branch-employee.dto.js';
import { UpdateBranchEmployeeDto } from './dto/update-branch-employee.dto.js';

interface AuthenticatedRequest extends Request {
  user: {
    sub: string;
    phoneNumber: string;
    role: string;
  };
}

@Controller('branches')
@UseGuards(AuthGuard)
export class BranchesController {
  constructor(private readonly branchesService: BranchesService) {}

  // OWNER AUTHORIZATION
  private checkOwner(req: AuthenticatedRequest) {
    if (req.user?.role !== 'OWNER') {
      throw new ForbiddenException('Only the owner can manage branches');
    }
  }

  // CREATE BRANCH
  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateBranchDto) {
    this.checkOwner(req);
    return this.branchesService.create(dto);
  }

  // GET ALL BRANCHES
  @Get()
  findAll(@Req() req: AuthenticatedRequest) {
    this.checkOwner(req);
    return this.branchesService.findAll();
  }

  // GET SINGLE BRANCH
  @Get(':id')
  findOne(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    this.checkOwner(req);
    return this.branchesService.findOne(id);
  }

  // CREATE EMPLOYEE INSIDE BRANCH
  @Post(':id/employees')
  createEmployee(
    @Req() req: AuthenticatedRequest,
    @Param('id') branchId: string,
    @Body() dto: CreateBranchEmployeeDto,
  ) {
    this.checkOwner(req);

    return this.branchesService.createEmployee(branchId, dto);
  }

  // UPDATE EMPLOYEE
  @Patch(':id/employees/:employeeId')
  updateBranchEmployee(
    @Req() req: AuthenticatedRequest,
    @Param('id') branchId: string,
    @Param('employeeId') employeeId: string,
    @Body() dto: UpdateBranchEmployeeDto,
  ) {
    this.checkOwner(req);

    return this.branchesService.updateBranchEmployee(branchId, employeeId, dto);
  }

  // GET ALL EMPLOYEES OF A BRANCH
  @Get(':id/employees')
  findBranchEmployees(
    @Req() req: AuthenticatedRequest,
    @Param('id') branchId: string,
  ) {
    this.checkOwner(req);

    return this.branchesService.findBranchEmployees(branchId);
  }

  // UPDATE BRANCH
  @Patch(':id')
  update(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: UpdateBranchDto,
  ) {
    this.checkOwner(req);

    return this.branchesService.update(id, dto);
  }

  // ACTIVATE / DEACTIVATE BRANCH
  @Patch(':id/status')
  updateStatus(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Body('isActive') isActive: boolean,
  ) {
    this.checkOwner(req);

    return this.branchesService.updateStatus(id, isActive);
  }
}
