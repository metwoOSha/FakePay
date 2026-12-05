import type { Merchant, PrismaClient } from '../../generated/prisma/client.js';
import { newId } from '../../common/utils/ids.js';
import { hashKey, keyPrefix, newSecretKey, newWebhookSecret } from './api-keys.js';

/** Shared by the admin API and the CLI script, so both make merchants the same way */
export async function createMerchantRecord(prisma: PrismaClient, name: string, webhookUrl: string | null = null) {
    const secretKey = newSecretKey();
    const merchant = await prisma.merchant.create({
        data: {
            id: newId('acct'),
            name,
            apiKeyHash: hashKey(secretKey),
            apiKeyPrefix: keyPrefix(secretKey),
            webhookUrl,
            webhookSecret: newWebhookSecret(),
        },
    });

    return { merchant, secretKey };
}

/** A new secret key; the old one stops working at once */
export async function rotateMerchantKey(prisma: PrismaClient, id: string) {
    const secretKey = newSecretKey();
    const merchant = await prisma.merchant.update({
        where: { id },
        data: { apiKeyHash: hashKey(secretKey), apiKeyPrefix: keyPrefix(secretKey) },
    });

    return { merchant, secretKey };
}

/** What can be shown about a merchant: never the key hash or the webhook secret */
export function toMerchantJson(merchant: Merchant) {
    return {
        id: merchant.id,
        object: 'merchant' as const,
        name: merchant.name,
        apiKeyPrefix: merchant.apiKeyPrefix,
        webhookUrl: merchant.webhookUrl,
        createdAt: merchant.createdAt.toISOString(),
    };
}
