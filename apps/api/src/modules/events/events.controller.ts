import { Controller, Get, HttpCode, HttpStatus, Param, Post, Query, UseGuards } from '@nestjs/common';
import type { Project } from '../../generated/prisma/client.js';
import { CurrentProject } from '../projects/current-project.decorator.js';
import { ProjectKeyGuard } from '../projects/project-key.guard.js';
import { ListEventsQueryDto } from './dto/list-events-query.dto.js';
import { EventsService } from './events.service.js';

@UseGuards(ProjectKeyGuard)
@Controller('v1')
export class EventsController {
    constructor(private readonly eventsService: EventsService) {}

    @Get('events')
    list(@CurrentProject() project: Project, @Query() query: ListEventsQueryDto) {
        return this.eventsService.list(project, query);
    }

    @Get('events/:id')
    findOne(@CurrentProject() project: Project, @Param('id') id: string) {
        return this.eventsService.findOne(project, id);
    }

    @Post('events/:id/resend')
    @HttpCode(HttpStatus.OK)
    resend(@CurrentProject() project: Project, @Param('id') id: string) {
        return this.eventsService.resend(project, id);
    }

    @Post('webhooks/test')
    sendTest(@CurrentProject() project: Project) {
        return this.eventsService.sendTest(project);
    }
}
