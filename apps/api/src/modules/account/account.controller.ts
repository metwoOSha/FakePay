import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Merchant } from '../../generated/prisma/client.js';
import { CurrentMerchant } from '../merchants/current-merchant.decorator.js';
import { MerchantAuthGuard } from '../merchants/merchant-auth.guard.js';
import { AccountService } from './account.service.js';
import { UpdateAccountDto } from './dto/update-account.dto.js';

@ApiTags('account')
@ApiBearerAuth()
@UseGuards(MerchantAuthGuard)
@Controller('v1/account')
export class AccountController {
    constructor(private readonly accountService: AccountService) {}

    @Get()
    @ApiOperation({ summary: 'Your merchant account' })
    get(@CurrentMerchant() merchant: Merchant) {
        return this.accountService.get(merchant);
    }

    @Patch()
    @ApiOperation({ summary: 'Set where webhooks go (null turns them off)' })
    update(@CurrentMerchant() merchant: Merchant, @Body() dto: UpdateAccountDto) {
        return this.accountService.setWebhookUrl(merchant, dto.webhookUrl);
    }
}
