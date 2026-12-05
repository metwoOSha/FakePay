import type { BadgeTone } from '@/components/Badge/Badge';
import type { WebhookEvent } from '@/types/event.types';
import type { PaymentStatus } from '@/types/payment.types';

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: BadgeTone }> = {
    pending: { label: 'Pending', tone: 'warning' },
    succeeded: { label: 'Succeeded', tone: 'success' },
    refunded: { label: 'Refunded', tone: 'info' },
    expired: { label: 'Expired', tone: 'muted' },
};

/** A pending event with tries behind it is being retried; one with none is about to go out */
export function deliveryStatus(event: WebhookEvent): { label: string; tone: BadgeTone } {
    const { status, attempts } = event.delivery;
    if (status === 'delivered') return { label: 'Delivered', tone: 'success' };
    if (status === 'failed') return { label: 'Failed', tone: 'danger' };
    return attempts > 0 ? { label: 'Retrying', tone: 'warning' } : { label: 'Sending', tone: 'muted' };
}

/** "200 OK", "200 OK after 1 retry", "The server answered 503, 4 tries so far", "500 …, 9 tries" */
export function deliveryAnswer(event: WebhookEvent) {
    const { status, attempts, lastStatusCode, lastError } = event.delivery;
    const tries = (n: number) => `${n} ${n === 1 ? 'try' : 'tries'}`;

    if (status === 'delivered') {
        const code = lastStatusCode ? `${lastStatusCode} OK` : 'OK';
        return attempts > 1 ? `${code} after ${attempts - 1} ${attempts === 2 ? 'retry' : 'retries'}` : code;
    }
    if (attempts === 0) return status === 'failed' ? (lastError ?? 'Not sent') : 'Not sent yet';

    const what = lastError ?? (lastStatusCode ? `The server answered ${lastStatusCode}` : 'No answer');
    return status === 'failed' ? `${what}, ${tries(attempts)}` : `${what}, ${tries(attempts)} so far`;
}
