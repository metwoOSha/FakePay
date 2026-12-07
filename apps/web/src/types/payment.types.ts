import type { WebhookEvent } from './event.types';

export const PAYMENT_STATUSES = ['pending', 'succeeded', 'refunded', 'expired'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export type Card = { brand: string | null; last4: string };

export type Payment = {
    id: string;
    object: 'payment';
    amount: number;
    currency: string;
    status: PaymentStatus;
    orderReference: string;
    description: string | null;
    metadata: Record<string, string>;
    checkoutUrl: string;
    successUrl: string;
    cancelUrl: string;
    card: Card | null;
    expiresAt: string;
    paidAt: string | null;
    refundedAt: string | null;
    createdAt: string;
};

export type PaymentDetails = Payment & { events: WebhookEvent[] };

/** How many payments each status has, and all of them */
export type PaymentCounts = Record<PaymentStatus | 'all', number>;

/** A page of a list, like Stripe's list objects */
export type Page<T> = {
    object: 'list';
    data: T[];
    page: number;
    limit: number;
    total: number;
    hasMore: boolean;
};
