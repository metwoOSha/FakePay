import { Module } from '@nestjs/common';
import { MerchantAuthGuard } from '../merchants/merchant-auth.guard.js';
import { PaymentExpiryService } from './payment-expiry.service.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';

@Module({
    controllers: [PaymentsController],
    providers: [PaymentsService, PaymentExpiryService, MerchantAuthGuard],
    exports: [PaymentsService, PaymentExpiryService],
})
export class PaymentsModule {}
