import { escapeHtml as e } from '../common/html.js';
import { returnUrl, type CheckoutPayment } from './checkout.service.js';
import { type CardErrors, type CardInput, TEST_CARDS } from './cards.js';

function money(amount: number, currency: string): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).format(amount / 100);
}

function groupDigits(number: string): string {
    return number.replace(/(\d{4})(?=\d)/g, '$1 ');
}

const STYLES = `
:root{--bg:#eef1f5;--surface:#fff;--ink:#111827;--muted:#5b6472;--line:#d9dee7;--accent:#1f4fd8;--accent-hover:#1a43b8;--danger:#b42318;--danger-bg:#fef3f2;--warn-bg:#fef0c7;--warn-ink:#93370d;--ok:#067647;--ok-bg:#ecfdf3}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
a{color:var(--accent)}
.top{max-width:920px;margin:0 auto;padding:20px 20px 0;display:flex;align-items:center;gap:12px}
.brand{font-weight:700;letter-spacing:-.01em;font-size:18px}
.badge{font-size:12px;font-weight:600;padding:2px 8px;border-radius:999px;background:var(--warn-bg);color:var(--warn-ink)}
.shell{max-width:920px;margin:16px auto 40px;padding:0 20px;display:grid;grid-template-columns:1fr 1.1fr;gap:20px;align-items:start}
.panel{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:28px}
.merchant{font-size:14px;color:var(--muted);margin:0}
.amount{font-size:40px;font-weight:700;letter-spacing:-.02em;margin:4px 0 8px;font-variant-numeric:tabular-nums}
.desc{margin:0 0 20px}
dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:6px 16px;font-size:14px}
dt{color:var(--muted)}dd{margin:0;font-variant-numeric:tabular-nums;word-break:break-all}
h1{font-size:18px;margin:0 0 16px}
label{display:block;font-size:14px;font-weight:500;margin:0 0 6px}
.field{margin-bottom:16px}
.row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
input{width:100%;font:inherit;padding:10px 12px;border:1px solid var(--line);border-radius:8px;background:#fff;color:var(--ink);font-variant-numeric:tabular-nums}
input:focus{outline:2px solid var(--accent);outline-offset:1px;border-color:var(--accent)}
input[aria-invalid=true]{border-color:var(--danger)}
.error{color:var(--danger);font-size:13px;margin:6px 0 0}
.alert{background:var(--danger-bg);color:var(--danger);border-radius:8px;padding:10px 12px;margin-bottom:16px;font-size:14px}
button{width:100%;font:inherit;font-weight:600;padding:12px;border:0;border-radius:8px;background:var(--accent);color:#fff;cursor:pointer}
button:hover{background:var(--accent-hover)}
button:focus-visible,a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.cancel{display:block;text-align:center;margin-top:14px;font-size:14px}
.cards{margin-top:20px;border-top:1px solid var(--line);padding-top:16px;font-size:13px}
.cards p{margin:0 0 8px;color:var(--muted)}
.cards ul{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.cards li{display:flex;justify-content:space-between;gap:12px}
.use{white-space:nowrap}
.cards code{font:13px ui-monospace,SFMono-Regular,Menlo,monospace}
.use{all:unset;cursor:pointer;color:var(--accent);font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.use:focus-visible{outline:2px solid var(--accent)}
.status{grid-column:1/-1;text-align:center;padding:48px 28px}
.status h1{font-size:22px;margin-bottom:8px}
.status p{color:var(--muted);margin:0 0 20px}
.status.ok h1{color:var(--ok)}
.foot{text-align:center;font-size:13px;color:var(--muted);margin:0 0 32px}
@media (max-width:720px){.shell{grid-template-columns:1fr}.amount{font-size:32px}.cards li{flex-direction:column;gap:0;margin-bottom:6px}}
`;

function page(title: string, body: string, script = ''): string {
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${e(title)} · FakePay</title>
<style>${STYLES}</style>
</head>
<body>
<header class="top"><span class="brand">FakePay</span><span class="badge">Test mode</span></header>
${body}
<p class="foot">FakePay is a test payment service. No real money moves.</p>
${script ? `<script>${script}</script>` : ''}
</body>
</html>`;
}

function summary(payment: CheckoutPayment): string {
    return `<section class="panel" aria-label="Order summary">
<p class="merchant">Pay ${e(payment.merchant.name)}</p>
<p class="amount">${e(money(payment.amount, payment.currency))}</p>
${payment.description ? `<p class="desc">${e(payment.description)}</p>` : ''}
<dl>
<dt>Order</dt><dd>${e(payment.orderReference)}</dd>
<dt>Time left</dt><dd><span id="countdown" data-expires="${e(payment.expiresAt.toISOString())}">until ${e(payment.expiresAt.toISOString().slice(11, 16))} UTC</span></dd>
</dl>
</section>`;
}

function field(name: keyof CardInput, label: string, value: string, errors: CardErrors, attrs: string): string {
    const error = errors[name];
    const errorId = `${name}-error`;

    return `<div class="field">
<label for="${name}">${label}</label>
<input id="${name}" name="${name}" value="${e(value)}" ${attrs} required${error ? ` aria-invalid="true" aria-describedby="${errorId}"` : ''}>
${error ? `<p class="error" id="${errorId}">${e(error)}</p>` : ''}
</div>`;
}

const FORM_SCRIPT = `
const n=document.getElementById('number'),x=document.getElementById('expiry'),c=document.getElementById('countdown');
n&&n.addEventListener('input',()=>{const d=n.value.replace(/\\D/g,'').slice(0,19);n.value=d.replace(/(\\d{4})(?=\\d)/g,'$1 ')});
x&&x.addEventListener('input',e=>{let d=x.value.replace(/\\D/g,'').slice(0,4);if(d.length>2)d=d.slice(0,2)+' / '+d.slice(2);x.value=e.inputType==='deleteContentBackward'?x.value:d});
document.querySelectorAll('.use').forEach(b=>b.addEventListener('click',()=>{n.value=b.dataset.number;document.getElementById('expiry').value=document.getElementById('expiry').value||'12 / 34';document.getElementById('cvc').value=document.getElementById('cvc').value||'123';document.getElementById('name').focus()}));
if(c){const end=Date.parse(c.dataset.expires);const tick=()=>{const s=Math.max(0,Math.round((end-Date.now())/1000));c.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');if(s===0)location.reload()};tick();setInterval(tick,1000)}
`;

export function checkoutPage(payment: CheckoutPayment, state: { values?: CardInput; errors?: CardErrors; declined?: string } = {}): string {
    const values = state.values ?? { number: '', expiry: '', cvc: '', name: '' };
    const errors = state.errors ?? {};

    const form = `<section class="panel" aria-labelledby="card-title">
<h1 id="card-title">Pay with card</h1>
${state.declined ? `<div class="alert" role="alert">${e(state.declined)} Try another card.</div>` : ''}
<form method="post" action="/checkout/${e(payment.id)}" novalidate>
${field('number', 'Card number', groupDigits(values.number.replace(/\D/g, '')), errors, 'inputmode="numeric" autocomplete="cc-number" placeholder="1234 1234 1234 1234"')}
<div class="row">
${field('expiry', 'Expiry', values.expiry, errors, 'inputmode="numeric" autocomplete="cc-exp" placeholder="MM / YY"')}
${field('cvc', 'CVC', '', errors, 'inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4"')}
</div>
${field('name', 'Name on card', values.name, errors, 'autocomplete="cc-name" placeholder="Full name"')}
<button type="submit">Pay ${e(money(payment.amount, payment.currency))}</button>
</form>
<a class="cancel" href="${e(returnUrl(payment.cancelUrl, payment.id))}">Cancel and return to ${e(payment.merchant.name)}</a>
<div class="cards">
<p>Test cards. Any future expiry and any CVC.</p>
<ul>${TEST_CARDS.map((card) => `<li><button type="button" class="use" data-number="${groupDigits(card.number)}" aria-label="Use ${groupDigits(card.number)}: ${e(card.result)}">${groupDigits(card.number)}</button><span>${e(card.result)}</span></li>`).join('')}</ul>
</div>
</section>`;

    return page(`Pay ${payment.merchant.name}`, `<main class="shell">${summary(payment)}${form}</main>`, FORM_SCRIPT);
}

export function statusPage(payment: CheckoutPayment): string {
    const back = (url: string, text: string) => `<a href="${e(returnUrl(url, payment.id))}">${e(text)}</a>`;

    const content = {
        SUCCEEDED: {
            title: 'Payment complete',
            text: `${money(payment.amount, payment.currency)} paid to ${payment.merchant.name}.`,
            link: back(payment.successUrl, `Return to ${payment.merchant.name}`),
            ok: true,
        },
        REFUNDED: {
            title: 'Payment refunded',
            text: `${money(payment.amount, payment.currency)} was returned to your card.`,
            link: back(payment.cancelUrl, `Return to ${payment.merchant.name}`),
            ok: false,
        },
        EXPIRED: {
            title: 'This payment has expired',
            text: 'The time to pay ran out. Start again on the merchant’s site.',
            link: back(payment.cancelUrl, `Return to ${payment.merchant.name}`),
            ok: false,
        },
        PENDING: { title: 'Payment pending', text: '', link: '', ok: false },
    }[payment.status];

    return page(
        content.title,
        `<main class="shell"><section class="panel status${content.ok ? ' ok' : ''}"><h1>${e(content.title)}</h1><p>${e(content.text)}</p>${content.link}</section></main>`
    );
}

export function notFoundPage(): string {
    return page(
        'Payment not found',
        '<main class="shell"><section class="panel status"><h1>Payment not found</h1><p>Check the link, or start again on the merchant’s site.</p></section></main>'
    );
}
