import { Module } from '@nestjs/common';
import { AuthService } from './auth/auth.service.js';
import { AuthModule } from './auth/auth.module.js';


@Module({
  imports: [AuthModule],
  controllers: [],
  providers: [AuthService],
})
export class AppModule {}
