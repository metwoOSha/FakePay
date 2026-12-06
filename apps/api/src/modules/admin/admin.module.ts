import { Module } from '@nestjs/common';
import { AdminTokenGuard } from './admin-token.guard.js';
import { AdminUsersController } from './admin-users.controller.js';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';

/** Running FakePay itself: users, projects and their keys. Behind ADMIN_TOKEN. */
@Module({
    controllers: [AdminController, AdminUsersController],
    providers: [AdminService, AdminTokenGuard],
})
export class AdminModule {}
