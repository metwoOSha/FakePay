import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import type { Project, User } from '../../generated/prisma/client.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { SameOriginGuard } from '../../common/guards/same-origin.guard.js';
import { SessionGuard } from '../../common/guards/session.guard.js';
import { CurrentProject } from './current-project.decorator.js';
import { CreateProjectDto, UpdateProjectDto } from './dto/project.dto.js';
import { ProjectAccessGuard } from './project-access.guard.js';
import { ProjectsService } from './projects.service.js';

/** The logged-in user's projects, for the dashboard */
@ApiExcludeController()
@UseGuards(SameOriginGuard, SessionGuard)
@Controller('api/projects')
export class ProjectsController {
    constructor(private readonly projectsService: ProjectsService) {}

    @Get()
    list(@CurrentUser() user: User) {
        return this.projectsService.list(user);
    }

    @Post()
    create(@CurrentUser() user: User, @Body() dto: CreateProjectDto) {
        return this.projectsService.create(user, dto);
    }

    @Get(':projectId')
    @UseGuards(ProjectAccessGuard)
    get(@CurrentProject() project: Project) {
        return this.projectsService.get(project);
    }

    @Patch(':projectId')
    @UseGuards(ProjectAccessGuard)
    update(@CurrentProject() project: Project, @Body() dto: UpdateProjectDto) {
        return this.projectsService.update(project, dto);
    }

    @Post(':projectId/rotate-key')
    @HttpCode(HttpStatus.OK)
    @UseGuards(ProjectAccessGuard)
    rotateKey(@CurrentProject() project: Project) {
        return this.projectsService.rotateKey(project);
    }

    @Post(':projectId/rotate-webhook-secret')
    @HttpCode(HttpStatus.OK)
    @UseGuards(ProjectAccessGuard)
    rotateWebhookSecret(@CurrentProject() project: Project) {
        return this.projectsService.rotateWebhookSecret(project);
    }
}
