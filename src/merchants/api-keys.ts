import { createHash, randomBytes } from 'node:crypto';

const KEY_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function randomString(length: number): string {
    const bytes = randomBytes(length);
    return Array.from(bytes, (byte) => KEY_CHARS[byte % KEY_CHARS.length]).join('');
}

/** Secret API key the merchant sends with every request */
export function newSecretKey(): string {
    return `sk_test_${randomString(32)}`;
}

/** Shared secret that signs webhooks */
export function newWebhookSecret(): string {
    return `whsec_${randomString(32)}`;
}

/** Keys are stored only as a hash, like passwords */
export function hashKey(key: string): string {
    return createHash('sha256').update(key).digest('hex');
}

/** "sk_test_4fQ…", enough to tell keys apart in a list */
export function keyPrefix(key: string): string {
    return `${key.slice(0, 12)}…`;
}
