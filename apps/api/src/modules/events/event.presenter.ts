import type { WebhookEvent } from '../../generated/prisma/client.js';

type Payload = { data?: unknown };

/** An event with how its webhook delivery went */
export function toEventJson(event: WebhookEvent) {
    return {
        id: event.id,
        object: 'event' as const,
        type: event.type,
        createdAt: event.createdAt.toISOString(),
        data: (event.payload as Payload).data ?? null,
        delivery: {
            status: event.status.toLowerCase(),
            attempts: event.attempts,
            lastStatusCode: event.lastStatusCode,
            lastError: event.lastError,
            nextAttemptAt: event.status === 'PENDING' ? event.nextAttemptAt.toISOString() : null,
            deliveredAt: event.deliveredAt?.toISOString() ?? null,
        },
    };
}

export type EventJson = ReturnType<typeof toEventJson>;
