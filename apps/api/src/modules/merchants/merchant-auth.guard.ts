import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import type { Merchant } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { hashKey } from './api-keys.js';

export type MerchantRequest = Request & { merchant: Merchant };

/** Lets in requests with a valid secret key: `Authorization: Bearer sk_test_…` */
@Injectable()
export class MerchantAuthGuard implements CanActivate {
    constructor(private readonly prismaService: PrismaService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest<MerchantRequest>();
        const [scheme, key] = (request.headers.authorization ?? '').split(' ');

        if (scheme !== 'Bearer' || !key?.startsWith('sk_test_')) {
            throw new UnauthorizedException('Send your secret key: Authorization: Bearer sk_test_…');
        }

        const merchant = await this.prismaService.merchant.findUnique({ where: { apiKeyHash: hashKey(key) } });

        if (!merchant) {
            throw new UnauthorizedException('Invalid API key');
        }

        request.merchant = merchant;
        return true;
    }
}
