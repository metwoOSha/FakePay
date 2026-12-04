import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { appConfig, databaseConfig, validateEnv } from './config/index.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { CheckoutModule } from './checkout/checkout.module.js';
import { WebhooksModule } from './webhooks/webhooks.module.js';
import { AdminModule } from './admin/admin.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { EventsModule } from './events/events.module.js';
import { AccountModule } from './account/account.module.js';
import { HomeController } from './home.controller.js';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            validate: validateEnv,
            load: [appConfig, databaseConfig],
        }),
        PrismaModule,
        PaymentsModule,
        CheckoutModule,
        WebhooksModule,
        EventsModule,
        AccountModule,
        AdminModule,
        DashboardModule,
    ],
    controllers: [HomeController],
})
export class AppModule {}
