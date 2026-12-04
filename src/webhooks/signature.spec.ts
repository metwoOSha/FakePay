import { describe, expect, it } from 'vitest';
import { signatureHeader, verifySignature } from './signature.js';

const secret = 'whsec_test';
const body = JSON.stringify({ id: 'evt_1', type: 'payment.succeeded' });

describe('webhook signature', () => {
    it('accepts a fresh, correct signature', () => {
        expect(verifySignature(secret, body, signatureHeader(secret, body))).toBe(true);
    });

    it('rejects a changed body, a wrong secret and a broken header', () => {
        const header = signatureHeader(secret, body);

        expect(verifySignature(secret, body.replace('succeeded', 'refunded'), header)).toBe(false);
        expect(verifySignature('whsec_other', body, header)).toBe(false);
        expect(verifySignature(secret, body, 'nonsense')).toBe(false);
    });

    it('rejects an old signature, so a captured webhook can not be replayed later', () => {
        const tenMinutesAgo = Math.floor(Date.now() / 1000) - 600;

        expect(verifySignature(secret, body, signatureHeader(secret, body, tenMinutesAgo))).toBe(false);
    });
});
