import type { PaymentAttempt } from '../../generated/prisma/client.js';
import { escapeHtml as e } from '../../common/utils/html.js';
import { dateTime, money } from '../../common/utils/format.js';
import type { EventJson } from '../events/event.presenter.js';
import type { PaymentJson } from '../payments/payment.presenter.js';

type Page<T> = { data: T[]; page: number; limit: number; total: number; hasMore: boolean };
type MerchantJson = { id: string; name: string; apiKeyPrefix: string; webhookUrl: string | null };
type Section = 'payments' | 'events' | 'settings';

const STYLES = `
:root{--bg:#eef1f5;--surface:#fff;--ink:#111827;--muted:#5b6472;--line:#d9dee7;--soft:#f6f7f9;--accent:#1f4fd8;--accent-hover:#1a43b8;--danger:#b42318;--danger-bg:#fef3f2;--warn-bg:#fef0c7;--warn-ink:#93370d;--ok:#067647;--ok-bg:#ecfdf3;--info-bg:#eff4ff;--info-ink:#1849a9}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:var(--accent)}
a:focus-visible,button:focus-visible,input:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.bar{background:var(--surface);border-bottom:1px solid var(--line)}
.bar-in{max-width:1120px;margin:0 auto;padding:12px 20px;display:flex;align-items:center;gap:20px;flex-wrap:wrap}
.brand{font-weight:700;font-size:17px;text-decoration:none;color:var(--ink)}
.badge{font-size:12px;font-weight:600;padding:2px 8px;border-radius:999px;background:var(--warn-bg);color:var(--warn-ink)}
nav{display:flex;gap:4px}
nav a{text-decoration:none;color:var(--muted);padding:6px 10px;border-radius:6px}
nav a[aria-current=page]{color:var(--ink);background:var(--soft);font-weight:600}
.who{margin-left:auto;display:flex;align-items:center;gap:12px;color:var(--muted);font-size:14px}
main{max-width:1120px;margin:0 auto;padding:24px 20px 48px}
h1{font-size:22px;margin:0 0 16px}
h2{font-size:16px;margin:28px 0 10px}
.panel{background:var(--surface);border:1px solid var(--line);border-radius:10px}
.pad{padding:20px}
table{width:100%;border-collapse:collapse;font-size:14px}
th{text-align:left;font-weight:600;color:var(--muted);font-size:13px;padding:10px 14px;border-bottom:1px solid var(--line);white-space:nowrap}
td{padding:10px 14px;border-bottom:1px solid var(--line);vertical-align:top}
tr:last-child td{border-bottom:0}
.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.mono{font:13px ui-monospace,SFMono-Regular,Menlo,monospace;word-break:break-all}
.muted{color:var(--muted)}
.empty{padding:32px;text-align:center;color:var(--muted)}
.pill{display:inline-block;font-size:12px;font-weight:600;padding:2px 8px;border-radius:999px;white-space:nowrap}
.s-pending{background:var(--info-bg);color:var(--info-ink)}
.s-succeeded,.s-delivered{background:var(--ok-bg);color:var(--ok)}
.s-expired{background:var(--soft);color:var(--muted)}
.s-refunded{background:var(--warn-bg);color:var(--warn-ink)}
.s-failed{background:var(--danger-bg);color:var(--danger)}
.filters{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.filters a{text-decoration:none;font-size:14px;padding:4px 10px;border:1px solid var(--line);border-radius:999px;color:var(--ink);background:var(--surface)}
.filters a[aria-current=true]{border-color:var(--accent);color:var(--accent);font-weight:600}
.pager{display:flex;justify-content:space-between;align-items:center;margin-top:12px;font-size:14px;color:var(--muted)}
.head{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px}
.head h1{margin:0}
.head .push{margin-left:auto}
dl{display:grid;grid-template-columns:160px 1fr;gap:8px 16px;margin:0;font-size:14px}
dt{color:var(--muted)}dd{margin:0}
.big{font-size:30px;font-weight:700;letter-spacing:-.02em;font-variant-numeric:tabular-nums;margin:0 0 4px}
button,.button{font:inherit;font-size:14px;font-weight:600;padding:7px 12px;border-radius:8px;border:1px solid var(--accent);background:var(--accent);color:#fff;cursor:pointer;text-decoration:none;display:inline-block}
button:hover{background:var(--accent-hover)}
button.ghost{background:var(--surface);color:var(--ink);border-color:var(--line)}
button.ghost:hover{background:var(--soft)}
button.link{all:unset;cursor:pointer;color:var(--muted);font-size:14px}
button.link:hover{color:var(--ink)}
button.small{font-size:13px;padding:4px 10px}
form.inline{display:inline}
label{display:block;font-size:14px;font-weight:500;margin-bottom:6px}
input{width:100%;font:inherit;padding:9px 12px;border:1px solid var(--line);border-radius:8px}
input[aria-invalid=true]{border-color:var(--danger)}
.row{display:flex;gap:8px}.row input{flex:1}
.note{background:var(--info-bg);color:var(--info-ink);border-radius:8px;padding:10px 14px;margin-bottom:16px;font-size:14px}
.note.ok{background:var(--ok-bg);color:var(--ok)}
.note.bad{background:var(--danger-bg);color:var(--danger)}
.error{color:var(--danger);font-size:13px;margin:6px 0 0}
details summary{cursor:pointer;color:var(--accent)}
pre{background:var(--soft);border-radius:8px;padding:12px;overflow:auto;font-size:13px;margin:0}
.login{max-width:420px;margin:72px auto;padding:0 20px}
.login .panel{padding:28px}
.login p{color:var(--muted);font-size:14px}
.scroll{overflow-x:auto}
.scroll table{min-width:780px}
.nowrap{white-space:nowrap}
.idtitle{font:600 18px ui-monospace,SFMono-Regular,Menlo,monospace;margin:0;word-break:break-all}
@media (max-width:720px){dl{grid-template-columns:1fr}.who{margin-left:0}}
`;

function shell(title: string, body: string, nav?: { section: Section; merchant: MerchantJson }): string {
    const link = (section: Section, text: string) =>
        `<a href="/dashboard/${section}"${nav?.section === section ? ' aria-current="page"' : ''}>${text}</a>`;

    const bar = nav
        ? `<header class="bar"><div class="bar-in">
<a class="brand" href="/dashboard/payments">FakePay</a><span class="badge">Test mode</span>
<nav aria-label="Dashboard">${link('payments', 'Payments')}${link('events', 'Webhooks')}${link('settings', 'Settings')}</nav>
<div class="who"><span>${e(nav.merchant.name)}</span><form class="inline" method="post" action="/dashboard/logout"><button class="link" type="submit">Log out</button></form></div>
</div></header>`
        : '';

    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${e(title)} · FakePay dashboard</title>
<style>${STYLES}</style>
</head>
<body>
${bar}
${body}
</body>
</html>`;
}

function pill(status: string): string {
    return `<span class="pill s-${e(status)}">${e(status)}</span>`;
}

function query(params: Record<string, string | number | undefined>): string {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== '') search.set(key, String(value));
    const text = search.toString();
    return text ? `?${text}` : '';
}

function filters(base: string, param: string, current: string | undefined, options: readonly string[]) {
    const chip = (value: string | undefined, text: string) =>
        `<a href="${base}${query({ [param]: value })}"${current === value ? ' aria-current="true"' : ''}>${text}</a>`;
    return `<div class="filters">${chip(undefined, 'All')}${options.map((option) => chip(option, option)).join('')}</div>`;
}

function pager(base: string, page: Page<unknown>, params: Record<string, string | undefined>): string {
    const from = page.total === 0 ? 0 : (page.page - 1) * page.limit + 1;
    const to = Math.min(page.page * page.limit, page.total);
    const prev = page.page > 1 ? `<a href="${base}${query({ ...params, page: page.page - 1 })}">Previous</a>` : '<span></span>';
    const next = page.hasMore ? `<a href="${base}${query({ ...params, page: page.page + 1 })}">Next</a>` : '<span></span>';
    return `<div class="pager">${prev}<span>${from}–${to} of ${page.total}</span>${next}</div>`;
}

/** Only paths inside the dashboard may be used to come back after a form */
export function safeBack(value: unknown, fallback: string): string {
    return typeof value === 'string' && /^\/dashboard(\/|\?|$)/.test(value) && !value.includes('//') ? value : fallback;
}

export function loginPage(error?: string): string {
    return shell(
        'Log in',
        `<main class="login"><section class="panel" aria-labelledby="login-title">
<p class="badge" style="display:inline-block;margin:0 0 12px">Test mode</p>
<h1 id="login-title">FakePay dashboard</h1>
<p>Log in with your secret API key. It starts with <span class="mono">sk_test_</span>.</p>
${error ? `<div class="note bad" role="alert">${e(error)}</div>` : ''}
<form method="post" action="/dashboard/login">
<label for="secretKey">Secret key</label>
<input id="secretKey" name="secretKey" type="password" autocomplete="off" required${error ? ' aria-invalid="true"' : ''}>
<p></p>
<button type="submit">Log in</button>
</form>
</section></main>`
    );
}

export function paymentsPage(
    merchant: MerchantJson,
    page: Page<PaymentJson>,
    status: string | undefined,
    statuses: readonly string[]
): string {
    const rows = page.data
        .map(
            (p) => `<tr>
<td class="muted nowrap">${e(dateTime(p.createdAt))}</td>
<td><a class="mono" href="/dashboard/payments/${e(p.id)}">${e(p.id)}</a></td>
<td>${e(p.orderReference)}</td>
<td>${p.description ? e(p.description) : '<span class="muted">—</span>'}</td>
<td class="num">${e(money(p.amount, p.currency))}</td>
<td>${pill(p.status)}</td>
<td class="muted">${p.card ? `${e(p.card.brand)} ·· ${e(p.card.last4)}` : '—'}</td>
</tr>`
        )
        .join('');

    const table = page.data.length
        ? `<div class="scroll"><table><thead><tr><th>Created</th><th>Payment</th><th>Order</th><th>Description</th><th class="num">Amount</th><th>Status</th><th>Card</th></tr></thead><tbody>${rows}</tbody></table></div>`
        : `<p class="empty">${status ? `No ${e(status)} payments.` : 'No payments yet. Create one with POST /v1/payments.'}</p>`;

    return shell(
        'Payments',
        `<main><h1>Payments</h1>
${filters('/dashboard/payments', 'status', status, statuses)}
<section class="panel" aria-label="Payments">${table}</section>
${pager('/dashboard/payments', page, { status })}
</main>`,
        { section: 'payments', merchant }
    );
}

function eventsTable(events: EventJson[], back: string, showPayment: boolean): string {
    if (!events.length) return '<p class="empty">No events yet.</p>';

    const rows = events
        .map((event) => {
            const payment = (event.data as { payment?: PaymentJson } | null)?.payment;
            const response = event.delivery.lastStatusCode ?? event.delivery.lastError ?? '—';
            return `<tr>
<td class="muted nowrap">${e(dateTime(event.createdAt))}</td>
<td class="mono">${e(event.type)}</td>
${showPayment ? `<td>${payment ? `<a class="mono" href="/dashboard/payments/${e(payment.id)}">${e(payment.orderReference)}</a>` : '<span class="muted">—</span>'}</td>` : ''}
<td>${pill(event.delivery.status)}</td>
<td class="num">${event.delivery.attempts}</td>
<td class="muted">${e(String(response))}${event.delivery.nextAttemptAt ? `<br>next try ${e(dateTime(event.delivery.nextAttemptAt))}` : ''}</td>
<td><form class="inline" method="post" action="/dashboard/events/${e(event.id)}/resend"><input type="hidden" name="back" value="${e(back)}"><button class="ghost small" type="submit">Resend</button></form></td>
</tr>`;
        })
        .join('');

    return `<div class="scroll"><table><thead><tr><th>Created</th><th>Event</th>${showPayment ? '<th>Order</th>' : ''}<th>Delivery</th><th class="num">Tries</th><th>Last answer</th><th><span class="muted">Action</span></th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

export function paymentPage(
    merchant: MerchantJson,
    payment: PaymentJson,
    attempts: PaymentAttempt[],
    events: EventJson[],
    notice?: string
): string {
    const back = `/dashboard/payments/${payment.id}`;
    const attemptRows = attempts
        .map(
            (a) =>
                `<tr><td class="muted">${e(dateTime(a.createdAt.toISOString()))}</td><td>${e(a.cardBrand)} ·· ${e(a.cardLast4)}</td><td>${a.succeeded ? pill('succeeded') : `${pill('failed')} <span class="mono">${e(a.failureCode ?? '')}</span>`}</td></tr>`
        )
        .join('');

    const refund =
        payment.status === 'succeeded'
            ? `<form class="inline push" method="post" action="/dashboard/payments/${e(payment.id)}/refund"><button class="ghost" type="submit">Refund ${e(money(payment.amount, payment.currency))}</button></form>`
            : '';

    return shell(
        payment.id,
        `<main>
<p><a href="/dashboard/payments">← Payments</a></p>
${notice ? `<div class="note ok" role="status">${e(notice)}</div>` : ''}
<div class="head"><h1 class="idtitle">${e(payment.id)}</h1>${pill(payment.status)}${refund}</div>
<section class="panel pad" aria-label="Payment">
<p class="big">${e(money(payment.amount, payment.currency))}</p>
<p class="muted" style="margin:0 0 16px">${payment.description ? e(payment.description) : 'No description'}</p>
<dl>
<dt>Order reference</dt><dd>${e(payment.orderReference)}</dd>
<dt>Card</dt><dd>${payment.card ? `${e(payment.card.brand)} ·· ${e(payment.card.last4)}` : '—'}</dd>
<dt>Last decline</dt><dd>${payment.failureCode ? `<span class="mono">${e(payment.failureCode)}</span>` : '—'}</dd>
<dt>Created</dt><dd>${e(dateTime(payment.createdAt))}</dd>
<dt>Expires</dt><dd>${e(dateTime(payment.expiresAt))}</dd>
<dt>Paid</dt><dd>${e(dateTime(payment.paidAt))}</dd>
<dt>Refunded</dt><dd>${e(dateTime(payment.refundedAt))}</dd>
<dt>Checkout page</dt><dd><a class="mono" href="${e(payment.checkoutUrl)}">${e(payment.checkoutUrl)}</a></dd>
<dt>Metadata</dt><dd>${Object.keys(payment.metadata as object).length ? `<pre>${e(JSON.stringify(payment.metadata, null, 2))}</pre>` : '—'}</dd>
</dl>
</section>
<h2>Card attempts</h2>
<section class="panel" aria-label="Card attempts">${attempts.length ? `<table><thead><tr><th>When</th><th>Card</th><th>Result</th></tr></thead><tbody>${attemptRows}</tbody></table>` : '<p class="empty">No cards tried yet.</p>'}</section>
<h2>Webhooks</h2>
<section class="panel" aria-label="Webhooks">${eventsTable(events, back, false)}</section>
</main>`,
        { section: 'payments', merchant }
    );
}

export function eventsPage(merchant: MerchantJson, page: Page<EventJson>, delivery: string | undefined, notice?: string): string {
    const back = `/dashboard/events${query({ delivery, page: page.page > 1 ? page.page : undefined })}`;
    const noUrl = merchant.webhookUrl
        ? `<p class="muted" style="margin:0">Sent to <span class="mono">${e(merchant.webhookUrl)}</span></p>`
        : '<div class="note bad">No webhook URL yet, so nothing is sent. <a href="/dashboard/settings">Add one in Settings</a>.</div>';

    return shell(
        'Webhooks',
        `<main>
${notice ? `<div class="note ok" role="status">${e(notice)}</div>` : ''}
<div class="head"><h1>Webhooks</h1><form class="inline push" method="post" action="/dashboard/webhooks/test"><button type="submit">Send test webhook</button></form></div>
${noUrl}
<p></p>
${filters('/dashboard/events', 'delivery', delivery, ['pending', 'delivered', 'failed'])}
<section class="panel" aria-label="Webhook events">${eventsTable(page.data, back, true)}</section>
${pager('/dashboard/events', page, { delivery })}
</main>`,
        { section: 'events', merchant }
    );
}

export function settingsPage(
    merchant: MerchantJson,
    webhookSecret: string,
    state: { notice?: string; error?: string; value?: string } = {}
): string {
    const value = state.value ?? merchant.webhookUrl ?? '';

    return shell(
        'Settings',
        `<main><h1>Settings</h1>
${state.notice ? `<div class="note ok" role="status">${e(state.notice)}</div>` : ''}
<section class="panel pad" aria-label="Account">
<dl>
<dt>Account</dt><dd class="mono">${e(merchant.id)}</dd>
<dt>Name</dt><dd>${e(merchant.name)}</dd>
<dt>Secret key</dt><dd><span class="mono">${e(merchant.apiKeyPrefix)}</span> <span class="muted">Only the start is kept. A new key comes from the FakePay admin.</span></dd>
</dl>
</section>
<h2>Webhooks</h2>
<section class="panel pad" aria-label="Webhook settings">
<form method="post" action="/dashboard/settings" novalidate>
<label for="webhookUrl">Webhook URL</label>
<div class="row"><input id="webhookUrl" name="webhookUrl" type="url" value="${e(value)}" placeholder="https://api.example.com/payments/webhook"${state.error ? ' aria-invalid="true" aria-describedby="webhookUrl-error"' : ''}><button type="submit">Save</button></div>
${state.error ? `<p class="error" id="webhookUrl-error">${e(state.error)}</p>` : ''}
<p class="muted" style="font-size:13px">Leave empty to stop sending webhooks.</p>
</form>
<details><summary>Show webhook signing secret</summary><p class="mono">${e(webhookSecret)}</p><p class="muted" style="font-size:13px">Check the FakePay-Signature header with it. See the README.</p></details>
</section>
</main>`,
        { section: 'settings', merchant }
    );
}
