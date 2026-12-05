import { Module } from '@nestjs/common';
import { SameOriginGuard } from '../../common/guards/same-origin.guard.js';
import { SessionGuard } from '../../common/guards/session.guard.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

@Module({
    controllers: [AuthController],
    providers: [AuthService, SessionGuard, SameOriginGuard],
    exports: [AuthService, SessionGuard, SameOriginGuard],
})
export class AuthModule {}
