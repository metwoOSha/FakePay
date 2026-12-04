import { Module } from '@nestjs/common';
import { MerchantAuthGuard } from '../merchants/merchant-auth.guard.js';
import { AccountController } from './account.controller.js';
import { AccountService } from './account.service.js';

@Module({
    controllers: [AccountController],
    providers: [AccountService, MerchantAuthGuard],
    exports: [AccountService],
})
export class AccountModule {}
