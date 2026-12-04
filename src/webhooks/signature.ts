import { createHmac, timingSafeEqual } from 'node:crypto';

/** Name of the header with the signature, like Stripe-Signature */
export const SIGNATURE_HEADER = 'FakePay-Signature';

/** Signature is HMAC-SHA256 of "<timestamp>.<raw body>" with the merchant's webhook secret */
export function sign(secret: string, timestamp: number, body: string): string {
    return createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
}

/** Header value: "t=1733280000,v1=5257a8…" */
export function signatureHeader(secret: string, body: string, timestamp = Math.floor(Date.now() / 1000)): string {
    return `t=${timestamp},v1=${sign(secret, timestamp, body)}`;
}

/**
 * What a merchant does with a webhook: check the signature and that it is fresh.
 * Exported so tests (and the README) use the exact same rules.
 */
export function verifySignature(secret: string, body: string, header: string, toleranceSeconds = 300, now = Date.now()): boolean {
    const parts = Object.fromEntries(header.split(',').map((part) => part.split('=') as [string, string]));
    const timestamp = Number(parts['t']);

    if (!Number.isInteger(timestamp) || !parts['v1']) return false;
    if (Math.abs(now / 1000 - timestamp) > toleranceSeconds) return false;

    const expected = Buffer.from(sign(secret, timestamp, body), 'hex');
    const received = Buffer.from(parts['v1'], 'hex');

    return expected.length === received.length && timingSafeEqual(expected, received);
}
