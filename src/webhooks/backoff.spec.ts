import { describe, expect, it } from 'vitest';
import { MAX_ATTEMPTS, nextAttemptAt } from './backoff.js';

describe('webhook backoff', () => {
    const now = new Date('2026-12-04T12:00:00.000Z');

    it('waits longer after each failed try', () => {
        expect(nextAttemptAt(1, now)).toEqual(new Date('2026-12-04T12:00:10.000Z'));
        expect(nextAttemptAt(2, now)).toEqual(new Date('2026-12-04T12:00:30.000Z'));
        expect(nextAttemptAt(8, now)).toEqual(new Date('2026-12-04T18:00:00.000Z'));
    });

    it('gives up after the last retry', () => {
        expect(nextAttemptAt(MAX_ATTEMPTS, now)).toBeNull();
    });
});
