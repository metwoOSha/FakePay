import { Module } from '@nestjs/common';
import { MerchantAuthGuard } from '../merchants/merchant-auth.guard.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';

@Module({
    controllers: [PaymentsController],
    providers: [PaymentsService, MerchantAuthGuard],
})
export class PaymentsModule {}
