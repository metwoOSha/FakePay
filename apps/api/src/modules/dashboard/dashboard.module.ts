import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { EventsModule } from '../events/events.module.js';
import { PaymentsModule } from '../payments/payments.module.js';
import { ProjectsModule } from '../projects/projects.module.js';
import { DashboardController } from './dashboard.controller.js';

@Module({
    imports: [AuthModule, ProjectsModule, PaymentsModule, EventsModule],
    controllers: [DashboardController],
})
export class DashboardModule {}
