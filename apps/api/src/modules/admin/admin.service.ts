import { Injectable, NotFoundException } from '@nestjs/common';
import { newWebhookSecret } from '../merchants/api-keys.js';
import { createMerchantRecord, rotateMerchantKey, toMerchantJson } from '../merchants/merchant-records.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CreateMerchantDto, UpdateMerchantDto } from './dto/merchant.dto.js';

@Injectable()
export class AdminService {
    constructor(private readonly prismaService: PrismaService) {}

    async list() {
        const merchants = await this.prismaService.merchant.findMany({ orderBy: { createdAt: 'asc' } });
        return merchants.map(toMerchantJson);
    }

    /** The secret key and webhook secret are in this answer only */
    async create(dto: CreateMerchantDto) {
        const { merchant, secretKey } = await createMerchantRecord(this.prismaService, dto.name, dto.webhookUrl ?? null);
        return { ...toMerchantJson(merchant), secretKey, webhookSecret: merchant.webhookSecret };
    }

    async update(id: string, dto: UpdateMerchantDto) {
        await this.get(id);
        const merchant = await this.prismaService.merchant.update({ where: { id }, data: { name: dto.name, webhookUrl: dto.webhookUrl } });
        return toMerchantJson(merchant);
    }

    async rotateKey(id: string) {
        await this.get(id);
        const { merchant, secretKey } = await rotateMerchantKey(this.prismaService, id);
        return { ...toMerchantJson(merchant), secretKey };
    }

    /** Webhooks are signed with the new secret from now on; the merchant must update it on their side */
    async rotateWebhookSecret(id: string) {
        await this.get(id);
        const merchant = await this.prismaService.merchant.update({ where: { id }, data: { webhookSecret: newWebhookSecret() } });
        return { ...toMerchantJson(merchant), webhookSecret: merchant.webhookSecret };
    }

    private async get(id: string) {
        const merchant = await this.prismaService.merchant.findUnique({ where: { id } });

        if (!merchant) {
            throw new NotFoundException(`Merchant ${id} not found`);
        }

        return merchant;
    }
}
