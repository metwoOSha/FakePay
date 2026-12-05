/** 45000 UAH -> "₴450.00" */
export function money(amount: number, currency: string): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).format(amount / 100);
}

/** "2026-12-04T12:03:41.120Z" -> "2026-12-04 12:03 UTC" */
export function dateTime(iso: string | null | undefined): string {
    return iso ? `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC` : '—';
}
