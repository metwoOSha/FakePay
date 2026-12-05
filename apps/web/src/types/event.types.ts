export const DELIVERY_STATUSES = ['delivered', 'pending', 'failed'] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export type WebhookEvent = {
    id: string;
    object: 'event';
    type: string;
    createdAt: string;
    data: { payment?: { id: string; status: string; amount: number; currency: string; orderReference: string } } | null;
    delivery: {
        status: DeliveryStatus;
        attempts: number;
        lastStatusCode: number | null;
        lastError: string | null;
        nextAttemptAt: string | null;
        deliveredAt: string | null;
    };
};
