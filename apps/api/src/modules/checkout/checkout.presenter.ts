import type { CheckoutPayment } from './checkout.service.js';
import { returnUrl } from './checkout.service.js';

/** What the buyer's checkout page may see: no metadata, no webhooks, nothing of the project but its name */
export function toCheckoutJson(payment: CheckoutPayment) {
    return {
        id: payment.id,
        object: 'checkout' as const,
        status: payment.status.toLowerCase(),
        amount: payment.amount,
        currency: payment.currency,
        description: payment.description,
        orderReference: payment.orderReference,
        project: { name: payment.project.name },
        card: payment.cardLast4 ? { brand: payment.cardBrand, last4: payment.cardLast4 } : null,
        expiresAt: payment.expiresAt.toISOString(),
        /** "Back to the shop" while paying, and after an expired payment */
        cancelUrl: returnUrl(payment.cancelUrl, payment.id),
        /** Only once paid: where the buyer goes on */
        successUrl: payment.status === 'SUCCEEDED' ? returnUrl(payment.successUrl, payment.id) : null,
    };
}

export type CheckoutJson = ReturnType<typeof toCheckoutJson>;
