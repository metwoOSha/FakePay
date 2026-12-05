import { Module } from '@nestjs/common';
import { ProjectKeyGuard } from '../projects/project-key.guard.js';
import { PaymentExpiryService } from './payment-expiry.service.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';

@Module({
    controllers: [PaymentsController],
    providers: [PaymentsService, PaymentExpiryService, ProjectKeyGuard],
    exports: [PaymentsService, PaymentExpiryService],
})
export class PaymentsModule {}
