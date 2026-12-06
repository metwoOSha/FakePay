/** 45000 UAH → "₴450.00". Amounts come in minor units. */
export function formatMoney(amount: number, currency: string) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).format(amount / 100);
}

const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const dayMonth = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const full = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
});
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function sameDay(a: Date, b: Date) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** "Today, 21:32", "Yesterday, 22:05", "2 Dec, 20:47" */
export function formatWhen(iso: string, now = new Date()) {
    const at = new Date(iso);
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);

    const day = sameDay(at, now) ? 'Today' : sameDay(at, yesterday) ? 'Yesterday' : dayMonth.format(at);
    return `${day}, ${time.format(at)}`;
}

/** "4 Dec 2026, 19:11:52" */
export const formatDateTime = (iso: string) => full.format(new Date(iso));

/** "19:13" */
export const formatTime = (iso: string) => time.format(new Date(iso));

/** "1 Dec 2026" */
export const formatDate = (iso: string) => date.format(new Date(iso));

/** "visa" → "Visa", "mastercard" → "Mastercard", anything else → "Card" */
export function cardBrandName(brand: string | null) {
    if (brand === 'visa') return 'Visa';
    if (brand === 'mastercard') return 'Mastercard';
    return 'Card';
}
