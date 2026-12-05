import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { SameOriginGuard } from '../../common/guards/same-origin.guard.js';
import { SessionGuard } from '../../common/guards/session.guard.js';
import { type AppConfig, appConfig } from '../../config/index.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

@Module({
    imports: [
        // Counted in memory, per address and endpoint: enough for one instance
        ThrottlerModule.forRootAsync({
            inject: [appConfig.KEY],
            useFactory: (config: AppConfig) => [{ name: 'auth', ttl: 60_000, limit: config.authRateLimit }],
        }),
    ],
    controllers: [AuthController],
    providers: [AuthService, SessionGuard, SameOriginGuard],
    exports: [AuthService, SessionGuard, SameOriginGuard],
})
export class AuthModule {}
