import type { Payment } from '../../generated/prisma/client.js';

/** A payment as merchants see it in API responses and webhooks */
export function toPaymentJson(payment: Payment, publicUrl: string) {
    return {
        id: payment.id,
        object: 'payment' as const,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status.toLowerCase(),
        orderReference: payment.orderReference,
        description: payment.description,
        metadata: payment.metadata,
        checkoutUrl: `${publicUrl}/checkout/${payment.id}`,
        successUrl: payment.successUrl,
        cancelUrl: payment.cancelUrl,
        failureCode: payment.failureCode,
        card: payment.cardLast4 ? { brand: payment.cardBrand, last4: payment.cardLast4 } : null,
        expiresAt: payment.expiresAt.toISOString(),
        paidAt: payment.paidAt?.toISOString() ?? null,
        refundedAt: payment.refundedAt?.toISOString() ?? null,
        createdAt: payment.createdAt.toISOString(),
    };
}

export type PaymentJson = ReturnType<typeof toPaymentJson>;
