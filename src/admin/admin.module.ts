import { Module } from '@nestjs/common';
import { AdminTokenGuard } from './admin-token.guard.js';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';

/** Running FakePay itself: merchants and their keys. Behind ADMIN_TOKEN. */
@Module({
    controllers: [AdminController],
    providers: [AdminService, AdminTokenGuard],
})
export class AdminModule {}
