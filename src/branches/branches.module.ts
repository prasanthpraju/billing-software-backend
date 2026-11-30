
import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module.js';
import { UsersModule } from '../users/users.module.js';

import { AuthGuard } from '../auth/auth.guard.js';
import { BranchesController } from './branches.controller.js';
import { BranchesService } from './branches.service.js';

@Module({
  imports: [
    AuthModule,
    UsersModule,
  ],
  controllers: [
    BranchesController,
  ],
  providers: [
    BranchesService,
    AuthGuard,
  ],
  exports: [
    BranchesService,
  ],
})
export class BranchesModule {}
