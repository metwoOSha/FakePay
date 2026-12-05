import { Module } from '@nestjs/common';
import { MerchantAuthGuard } from '../merchants/merchant-auth.guard.js';
import { EventsController } from './events.controller.js';
import { EventsService } from './events.service.js';

@Module({
    controllers: [EventsController],
    providers: [EventsService, MerchantAuthGuard],
    exports: [EventsService],
})
export class EventsModule {}
