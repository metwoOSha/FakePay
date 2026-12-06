import type { Card, PaymentStatus } from './payment.types';

/** What the buyer's checkout page may see */
export type Checkout = {
    id: string;
    object: 'checkout';
    status: PaymentStatus;
    amount: number;
    currency: string;
    description: string | null;
    orderReference: string;
    project: { name: string };
    card: Card | null;
    expiresAt: string;
    cancelUrl: string;
    successUrl: string | null;
};

export type CardValues = { number: string; expiry: string; cvc: string; name: string };
export type CardErrors = Partial<Record<keyof CardValues, string>>;
