import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { BranchesModule } from './branches/branches.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    AuthModule,
    BranchesModule,
    UsersModule,
  ],
})
export class AppModule {}