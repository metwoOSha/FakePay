import { createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE = 'fp_session';
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

/**
 * A dashboard login is a signed cookie: "<merchantId>.<expires>.<signature>".
 * The signature also covers the API key hash, so rotating the key logs every dashboard out.
 */
function signature(secret: string, merchantId: string, expires: number, apiKeyHash: string): string {
    return createHmac('sha256', secret).update(`${merchantId}.${expires}.${apiKeyHash}`).digest('base64url');
}

export function createSession(secret: string, merchantId: string, apiKeyHash: string, now = Date.now()): string {
    const expires = Math.floor(now / 1000) + SESSION_TTL_SECONDS;
    return `${merchantId}.${expires}.${signature(secret, merchantId, expires, apiKeyHash)}`;
}

/** The merchant id inside a cookie value, before checking it against the merchant's key */
export function sessionMerchantId(value: string | undefined): string | null {
    return value?.split('.')[0] || null;
}

export function verifySession(secret: string, value: string, apiKeyHash: string, now = Date.now()): boolean {
    const [merchantId, expiresText, received] = value.split('.');
    const expires = Number(expiresText);

    if (!merchantId || !received || !Number.isInteger(expires) || expires < now / 1000) return false;

    const expected = Buffer.from(signature(secret, merchantId, expires, apiKeyHash));
    const given = Buffer.from(received);
    return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Read one cookie from the Cookie header, without a cookie-parser dependency */
export function readCookie(header: string | undefined, name: string): string | undefined {
    for (const part of (header ?? '').split(';')) {
        const [key, ...rest] = part.trim().split('=');
        if (key === name) return decodeURIComponent(rest.join('='));
    }
    return undefined;
}
