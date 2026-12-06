import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiExcludeController, ApiOperation } from '@nestjs/swagger';
import { AdminTokenGuard } from './admin-token.guard.js';
import { AdminService } from './admin.service.js';

/** Ours only: not in the API reference, which is for projects. The admin API is described in the README. */
@ApiExcludeController()
@UseGuards(AdminTokenGuard)
@Controller('admin/users')
export class AdminUsersController {
    constructor(private readonly adminService: AdminService) {}

    @Get()
    @ApiOperation({ summary: 'All users, oldest first, with how many projects each has' })
    listUsers() {
        return this.adminService.listUsers();
    }
}
