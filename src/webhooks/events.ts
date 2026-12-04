import type { Payment, Prisma } from '../generated/prisma/client.js';
import { newId } from '../common/ids.js';
import { toPaymentJson } from '../payments/payment.presenter.js';

export type EventType = 'payment.succeeded' | 'payment.failed' | 'payment.expired' | 'payment.refunded';

/**
 * Save an event for the merchant in the same transaction as the change it describes.
 * The delivery loop sends it later: if the transaction rolls back, there is no event to send.
 */
export async function recordEvent(tx: Prisma.TransactionClient, type: EventType, payment: Payment, publicUrl: string) {
    const id = newId('evt');
    const createdAt = new Date();

    await tx.webhookEvent.create({
        data: {
            id,
            merchantId: payment.merchantId,
            type,
            createdAt,
            payload: {
                id,
                object: 'event',
                type,
                createdAt: createdAt.toISOString(),
                data: { payment: toPaymentJson(payment, publicUrl) },
            },
        },
    });
}
