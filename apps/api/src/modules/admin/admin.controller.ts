import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiExcludeController, ApiOperation } from '@nestjs/swagger';
import { AdminTokenGuard } from './admin-token.guard.js';
import { AdminService } from './admin.service.js';
import { CreateProjectForUserDto, UpdateProjectDto } from './dto/project.dto.js';

/** Ours only: not in the API reference, which is for projects. The admin API is described in the README. */
@ApiExcludeController()
@UseGuards(AdminTokenGuard)
@Controller('admin/projects')
export class AdminController {
    constructor(private readonly adminService: AdminService) {}

    @Get()
    @ApiOperation({ summary: 'All projects' })
    list() {
        return this.adminService.list();
    }

    @Post()
    @ApiOperation({ summary: 'Create a project. The answer has its secret key and webhook secret, shown only this once.' })
    create(@Body() dto: CreateProjectForUserDto) {
        return this.adminService.create(dto);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Rename a project or change its webhook URL (null turns webhooks off)' })
    update(@Param('id') id: string, @Body() dto: UpdateProjectDto) {
        return this.adminService.update(id, dto);
    }

    @Post(':id/rotate-key')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Issue a new secret key. The old one stops working at once.' })
    rotateKey(@Param('id') id: string) {
        return this.adminService.rotateKey(id);
    }

    @Post(':id/rotate-webhook-secret')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Issue a new webhook secret. Webhooks are signed with it from now on.' })
    rotateWebhookSecret(@Param('id') id: string) {
        return this.adminService.rotateWebhookSecret(id);
    }
}
