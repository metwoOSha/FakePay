import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ProjectAccessGuard } from './project-access.guard.js';
import { ProjectsController } from './projects.controller.js';
import { ProjectsService } from './projects.service.js';

@Module({
    imports: [AuthModule],
    controllers: [ProjectsController],
    providers: [ProjectsService, ProjectAccessGuard],
    exports: [ProjectAccessGuard],
})
export class ProjectsModule {}
