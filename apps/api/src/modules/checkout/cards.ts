export type CardInput = { number: string; expiry: string; cvc: string; name: string };
export type CardErrors = Partial<Record<keyof CardInput, string>>;
export type Card = { brand: string; last4: string };

export function cardBrand(digits: string): string {
    if (digits.startsWith('4')) return 'visa';

    const firstTwo = Number(digits.slice(0, 2));
    const firstFour = Number(digits.slice(0, 4));
    if ((firstTwo >= 51 && firstTwo <= 55) || (firstFour >= 2221 && firstFour <= 2720)) return 'mastercard';

    return 'card';
}

/**
 * Check what the buyer typed, field by field. FakePay is fake: any 16 digits pay,
 * so only the shape is checked, never the number itself.
 */
export function checkCard(input: CardInput, now = new Date()): { ok: true; card: Card } | { ok: false; errors: CardErrors } {
    const errors: CardErrors = {};
    const digits = input.number.replace(/[\s-]/g, '');

    if (!/^\d{16}$/.test(digits)) {
        errors.number = 'Card number: enter 16 digits.';
    }

    const expiry = /^(\d{2})\s*\/\s*(\d{2})$/.exec(input.expiry.trim());
    const month = expiry ? Number(expiry[1]) : 0;
    const year = expiry ? 2000 + Number(expiry[2]) : 0;

    if (!expiry || month < 1 || month > 12) {
        errors.expiry = 'Expiry: enter it as MM / YY.';
    } else if (new Date(Date.UTC(year, month, 1)) <= now) {
        // A card is valid until the end of its expiry month
        errors.expiry = 'Expiry: this date has passed.';
    }

    if (!/^\d{3}$/.test(input.cvc.trim())) {
        errors.cvc = 'CVC: enter 3 digits.';
    }

    if (input.name.trim().length > 100) {
        errors.name = 'Name on card: at most 100 characters.';
    }

    if (Object.keys(errors).length > 0) return { ok: false, errors };

    // Only the brand and the last 4 digits are kept; the number and CVC are never stored
    return { ok: true, card: { brand: cardBrand(digits), last4: digits.slice(-4) } };
}
