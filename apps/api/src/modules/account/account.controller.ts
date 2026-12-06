import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Project } from '../../generated/prisma/client.js';
import { CurrentProject } from '../projects/current-project.decorator.js';
import { ProjectKeyGuard } from '../projects/project-key.guard.js';
import { AccountService } from './account.service.js';
import { UpdateAccountDto } from './dto/update-account.dto.js';

@ApiTags('account')
@ApiBearerAuth()
@UseGuards(ProjectKeyGuard)
@Controller('v1/project')
export class AccountController {
    constructor(private readonly accountService: AccountService) {}

    @Get()
    @ApiOperation({ summary: 'Your project' })
    get(@CurrentProject() project: Project) {
        return this.accountService.get(project);
    }

    @Patch()
    @ApiOperation({ summary: 'Set where webhooks go (null turns them off)' })
    update(@CurrentProject() project: Project, @Body() dto: UpdateAccountDto) {
        return this.accountService.setWebhookUrl(project, dto.webhookUrl);
    }
}
