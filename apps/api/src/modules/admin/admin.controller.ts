import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { AdminTokenGuard } from './admin-token.guard.js';
import { AdminService } from './admin.service.js';
import { CreateProjectForUserDto, UpdateProjectDto } from './dto/project.dto.js';

/** Ours only: not in the API reference, which is for projects. The admin API is described in the README. */
@UseGuards(AdminTokenGuard)
@Controller('admin/projects')
export class AdminController {
    constructor(private readonly adminService: AdminService) {}

    @Get()
    list() {
        return this.adminService.list();
    }

    @Post()
    create(@Body() dto: CreateProjectForUserDto) {
        return this.adminService.create(dto);
    }

    @Patch(':id')
    update(@Param('id') id: string, @Body() dto: UpdateProjectDto) {
        return this.adminService.update(id, dto);
    }

    @Post(':id/rotate-key')
    @HttpCode(HttpStatus.OK)
    rotateKey(@Param('id') id: string) {
        return this.adminService.rotateKey(id);
    }

    @Post(':id/rotate-webhook-secret')
    @HttpCode(HttpStatus.OK)
    rotateWebhookSecret(@Param('id') id: string) {
        return this.adminService.rotateWebhookSecret(id);
    }
}
