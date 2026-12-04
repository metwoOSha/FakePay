import { Module } from '@nestjs/common';
import { AccountModule } from '../account/account.module.js';
import { EventsModule } from '../events/events.module.js';
import { PaymentsModule } from '../payments/payments.module.js';
import { DashboardController } from './dashboard.controller.js';

@Module({
    imports: [PaymentsModule, EventsModule, AccountModule],
    controllers: [DashboardController],
})
export class DashboardModule {}
