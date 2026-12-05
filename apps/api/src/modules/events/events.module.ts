import { Module } from '@nestjs/common';
import { ProjectKeyGuard } from '../projects/project-key.guard.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

@Module({
    controllers: [EventsController],
    providers: [EventsService, ProjectKeyGuard],
    exports: [EventsService],
})
export class EventsModule {}
