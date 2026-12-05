import type { Payment, Prisma } from '../../generated/prisma/client.js';
import { newId } from '../../common/utils/ids.js';
import { toPaymentJson } from '../payments/payment.presenter.js';

export type PaymentEventType = 'payment.succeeded' | 'payment.failed' | 'payment.expired' | 'payment.refunded';
export type EventType = PaymentEventType | 'webhook.test';

/**
 * Save an event for the merchant in the same transaction as the change it describes.
 * The delivery loop sends it later: if the transaction rolls back, there is no event to send.
 */
export async function recordEvent(tx: Prisma.TransactionClient, type: PaymentEventType, payment: Payment, publicUrl: string) {
    return saveEvent(tx, payment.merchantId, type, { payment: toPaymentJson(payment, publicUrl) });
}

/** A webhook that only checks the merchant's endpoint and signature check work */
export async function recordTestEvent(tx: Prisma.TransactionClient, merchantId: string) {
    return saveEvent(tx, merchantId, 'webhook.test', { message: 'This is a test webhook from FakePay. Answer 2xx to confirm.' });
}

async function saveEvent(tx: Prisma.TransactionClient, merchantId: string, type: EventType, data: Prisma.InputJsonObject) {
    const id = newId('evt');
    const createdAt = new Date();

    return tx.webhookEvent.create({
        data: {
            id,
            merchantId,
            type,
            createdAt,
            payload: { id, object: 'event', type, createdAt: createdAt.toISOString(), data },
        },
    });
}
