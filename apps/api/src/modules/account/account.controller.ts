import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import type { Project } from '../../generated/prisma/client.js';
import { CurrentProject } from '../projects/current-project.decorator.js';
import { ProjectKeyGuard } from '../projects/project-key.guard.js';
import { AccountService } from './account.service.js';
import { UpdateAccountDto } from './dto/update-account.dto.js';

@UseGuards(ProjectKeyGuard)
@Controller('v1/project')
export class AccountController {
    constructor(private readonly accountService: AccountService) {}

    @Get()
    get(@CurrentProject() project: Project) {
        return this.accountService.get(project);
    }

    @Patch()
    update(@CurrentProject() project: Project, @Body() dto: UpdateAccountDto) {
        return this.accountService.setWebhookUrl(project, dto.webhookUrl);
    }
}
