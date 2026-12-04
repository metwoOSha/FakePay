export type CardInput = { number: string; expiry: string; cvc: string; name: string };
export type CardErrors = Partial<Record<keyof CardInput, string>>;
export type Card = { number: string; brand: string; last4: string };

export type ChargeOutcome = { succeeded: true } | { succeeded: false; code: string; message: string };

/** Cards to try on the checkout page. Any future expiry date and any 3 digits for CVC work. */
export const TEST_CARDS = [
    { number: '4242424242424242', result: 'Payment succeeds' },
    { number: '5555555555554444', result: 'Payment succeeds (Mastercard)' },
    { number: '4000000000000002', result: 'Declined: card declined' },
    { number: '4000000000009995', result: 'Declined: insufficient funds' },
    { number: '4000000000000069', result: 'Declined: expired card' },
] as const;

const DECLINES: Record<string, { code: string; message: string }> = {
    '4000000000000002': { code: 'card_declined', message: 'Your card was declined.' },
    '4000000000009995': { code: 'insufficient_funds', message: 'Your card has insufficient funds.' },
    '4000000000000069': { code: 'expired_card', message: 'Your card has expired.' },
};

const SUCCEEDING = new Set(['4242424242424242', '5555555555554444']);

/** The check digit every real card number passes (Luhn) */
export function passesLuhn(digits: string): boolean {
    let sum = 0;

    for (let i = 0; i < digits.length; i++) {
        let digit = Number(digits[digits.length - 1 - i]);
        if (i % 2 === 1) {
            digit *= 2;
            if (digit > 9) digit -= 9;
        }
        sum += digit;
    }

    return sum % 10 === 0;
}

export function cardBrand(digits: string): string {
    if (digits.startsWith('4')) return 'visa';

    const firstTwo = Number(digits.slice(0, 2));
    const firstFour = Number(digits.slice(0, 4));
    if ((firstTwo >= 51 && firstTwo <= 55) || (firstFour >= 2221 && firstFour <= 2720)) return 'mastercard';

    return 'card';
}

/** Check what the buyer typed, field by field, like a real checkout does before charging */
export function checkCard(input: CardInput, now = new Date()): { ok: true; card: Card } | { ok: false; errors: CardErrors } {
    const errors: CardErrors = {};
    const digits = input.number.replace(/[\s-]/g, '');

    if (!/^\d{12,19}$/.test(digits) || !passesLuhn(digits)) {
        errors.number = 'Enter a valid card number.';
    }

    const expiry = /^(\d{2})\s*\/\s*(\d{2})$/.exec(input.expiry.trim());
    const month = expiry ? Number(expiry[1]) : 0;
    const year = expiry ? 2000 + Number(expiry[2]) : 0;

    if (!expiry || month < 1 || month > 12) {
        errors.expiry = 'Enter the expiry date as MM / YY.';
    } else if (new Date(Date.UTC(year, month, 1)) <= now) {
        // A card is valid until the end of its expiry month
        errors.expiry = 'This card has expired.';
    }

    if (!/^\d{3,4}$/.test(input.cvc.trim())) {
        errors.cvc = 'Enter the 3 digits on the back.';
    }

    const name = input.name.trim();
    if (name.length < 2 || name.length > 100) {
        errors.name = 'Enter the name on the card.';
    }

    if (Object.keys(errors).length > 0) return { ok: false, errors };

    return { ok: true, card: { number: digits, brand: cardBrand(digits), last4: digits.slice(-4) } };
}

/** What the "bank" says. Only the test cards succeed; any other valid number is declined. */
export function charge(card: Card): ChargeOutcome {
    if (SUCCEEDING.has(card.number)) return { succeeded: true };

    return {
        succeeded: false,
        ...(DECLINES[card.number] ?? { code: 'card_declined', message: 'Your card was declined. Use a test card.' }),
    };
}
