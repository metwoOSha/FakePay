import { describe, expect, it } from 'vitest';
import { cardBrand, charge, checkCard, passesLuhn, TEST_CARDS } from './cards.js';

const now = new Date('2026-12-04T12:00:00.000Z');
const valid = { number: '4242 4242 4242 4242', expiry: '12/30', cvc: '123', name: 'Dmytro D' };

describe('cards', () => {
    it('checks the Luhn digit', () => {
        expect(passesLuhn('4242424242424242')).toBe(true);
        expect(passesLuhn('4242424242424241')).toBe(false);
    });

    it('tells the brand', () => {
        expect(cardBrand('4242424242424242')).toBe('visa');
        expect(cardBrand('5555555555554444')).toBe('mastercard');
        expect(cardBrand('2223003122003222')).toBe('mastercard');
        expect(cardBrand('6011111111111117')).toBe('card');
    });

    it('accepts a valid card with spaces', () => {
        expect(checkCard(valid, now)).toEqual({ ok: true, card: { number: '4242424242424242', brand: 'visa', last4: '4242' } });
    });

    it('names every wrong field', () => {
        const result = checkCard({ number: '1234', expiry: '13/30', cvc: '1', name: '' }, now);

        expect(result.ok).toBe(false);
        expect(Object.keys(!result.ok ? result.errors : {})).toEqual(['number', 'expiry', 'cvc', 'name']);
    });

    it('lets a card work until the end of its expiry month', () => {
        expect(checkCard({ ...valid, expiry: '12/26' }, now).ok).toBe(true);
        expect(checkCard({ ...valid, expiry: '11/26' }, now)).toMatchObject({ ok: false, errors: { expiry: 'This card has expired.' } });
    });

    it('answers for each test card as promised on the page', () => {
        const results = TEST_CARDS.map((card) => {
            const checked = checkCard({ ...valid, number: card.number }, now);
            return checked.ok ? charge(checked.card) : null;
        });

        expect(results.map((r) => (r?.succeeded ? 'ok' : r?.code))).toEqual([
            'ok',
            'ok',
            'card_declined',
            'insufficient_funds',
            'expired_card',
        ]);
    });

    it('declines any other valid card', () => {
        const checked = checkCard({ ...valid, number: '6011111111111117' }, now);
        expect(checked.ok && charge(checked.card)).toMatchObject({ succeeded: false, code: 'card_declined' });
    });
});
