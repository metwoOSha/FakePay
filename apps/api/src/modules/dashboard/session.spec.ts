import { describe, expect, it } from 'vitest';
import { createSession, readCookie, sessionProjectId, verifySession } from './session.js';

const secret = 'session-secret-for-tests-0123456789';

describe('dashboard session', () => {
    it('accepts its own fresh cookie', () => {
        const value = createSession(secret, 'proj_1', 'hash-a');

        expect(sessionProjectId(value)).toBe('proj_1');
        expect(verifySession(secret, value, 'hash-a')).toBe(true);
    });

    it('rejects a cookie after the key was rotated, or signed with another secret', () => {
        const value = createSession(secret, 'proj_1', 'hash-a');

        expect(verifySession(secret, value, 'hash-b')).toBe(false);
        expect(verifySession('another-secret-0123456789abcdef0123', value, 'hash-a')).toBe(false);
    });

    it('rejects an expired or edited cookie', () => {
        const old = createSession(secret, 'proj_1', 'hash-a', Date.now() - 9 * 60 * 60 * 1000);
        expect(verifySession(secret, old, 'hash-a')).toBe(false);

        const value = createSession(secret, 'proj_1', 'hash-a');
        expect(verifySession(secret, value.replace('proj_1', 'proj_2'), 'hash-a')).toBe(false);
    });

    it('reads a cookie from the header', () => {
        expect(readCookie('a=1; fp_session=proj_1.123.sig%3D; b=2', 'fp_session')).toBe('proj_1.123.sig=');
        expect(readCookie(undefined, 'fp_session')).toBeUndefined();
    });
});
