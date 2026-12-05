import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { appConfig, databaseConfig, mailConfig, validateEnv } from './config/index.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { MailModule } from './modules/mail/mail.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { ProjectsModule } from './modules/projects/projects.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { CheckoutModule } from './modules/checkout/checkout.module.js';
import { WebhooksModule } from './modules/webhooks/webhooks.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { EventsModule } from './modules/events/events.module.js';
import { AccountModule } from './modules/account/account.module.js';
import { HomeController } from './home.controller.js';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            validate: validateEnv,
            load: [appConfig, databaseConfig, mailConfig],
        }),
        PrismaModule,
        MailModule,
        AuthModule,
        ProjectsModule,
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
