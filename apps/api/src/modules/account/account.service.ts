import { Injectable } from '@nestjs/common';
import type { Merchant } from '../../generated/prisma/client.js';
import { toMerchantJson } from '../merchants/merchant-records.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class AccountService {
    constructor(private readonly prismaService: PrismaService) {}

    get(merchant: Merchant) {
        return toMerchantJson(merchant);
    }

    async setWebhookUrl(merchant: Merchant, webhookUrl: string | null) {
        const updated = await this.prismaService.merchant.update({ where: { id: merchant.id }, data: { webhookUrl } });
        return toMerchantJson(updated);
    }
}
