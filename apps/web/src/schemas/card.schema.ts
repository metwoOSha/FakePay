import { z } from 'zod';

/** The same checks the server makes, with the same words, so the buyer sees errors before paying */
function expiryError(value: string, now = new Date()) {
    const match = /^(\d{2}) \/ (\d{2})$/.exec(value);
    const month = match ? Number(match[1]) : 0;
    if (!match || month < 1 || month > 12) return 'Expiry: enter it as MM / YY.';
    // A card is valid until the end of its expiry month
    if (new Date(Date.UTC(2000 + Number(match[2]), month, 1)) <= now) return 'Expiry: this date has passed.';
    return null;
}

export const cardSchema = z
    .object({
        number: z.string().refine((value) => /^\d{16}$/.test(value.replace(/\s/g, '')), 'Card number: enter 16 digits.'),
        expiry: z.string(),
        cvc: z.string().regex(/^\d{3}$/, 'CVC: enter 3 digits.'),
        name: z.string().max(100, 'Name on card: at most 100 characters.'),
    })
    .superRefine((values, ctx) => {
        const error = expiryError(values.expiry);
        if (error) ctx.addIssue({ code: 'custom', path: ['expiry'], message: error });
    });

export type CardFormValues = z.infer<typeof cardSchema>;

/** "4242424242424242" → "4242 4242 4242 4242" */
export const groupCardNumber = (value: string) =>
    value
        .replace(/\D/g, '')
        .slice(0, 16)
        .replace(/(\d{4})(?=\d)/g, '$1 ');

/** "0828" → "08 / 28" */
export function formatExpiry(value: string) {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    return digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits;
}
