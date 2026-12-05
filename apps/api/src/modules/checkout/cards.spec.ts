import { describe, expect, it } from 'vitest';
import { cardBrand, checkCard } from './cards.js';

const now = new Date('2026-12-04T12:00:00.000Z');
const valid = { number: '1234 5678 9012 3456', expiry: '12/30', cvc: '123', name: 'Dmytro D' };

describe('cards', () => {
    it('tells the brand', () => {
        expect(cardBrand('4242424242424242')).toBe('visa');
        expect(cardBrand('5555555555554444')).toBe('mastercard');
        expect(cardBrand('2223003122003222')).toBe('mastercard');
        expect(cardBrand('6011111111111117')).toBe('card');
    });

    it('takes any 16 digits, spaces allowed', () => {
        expect(checkCard(valid, now)).toEqual({ ok: true, card: { brand: 'card', last4: '3456' } });
    });

    it('takes an empty name', () => {
        expect(checkCard({ ...valid, name: '' }, now).ok).toBe(true);
    });

    it('names every wrong field', () => {
        const result = checkCard({ number: '1234', expiry: '13/30', cvc: '1', name: 'x'.repeat(101) }, now);

        expect(result.ok).toBe(false);
        expect(Object.keys(!result.ok ? result.errors : {})).toEqual(['number', 'expiry', 'cvc', 'name']);
    });

    it('lets a card work until the end of its expiry month', () => {
        expect(checkCard({ ...valid, expiry: '12/26' }, now).ok).toBe(true);
        expect(checkCard({ ...valid, expiry: '11/26' }, now)).toMatchObject({
            ok: false,
            errors: { expiry: 'Expiry: this date has passed.' },
        });
    });
});
