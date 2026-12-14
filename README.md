# FakePay

A fake payment provider that behaves like a real one, without real money.

Use it in any project that needs a checkout but can't take real payments: pet projects, demos, test environments.
It works the way Stripe or WayForPay do, so the code you write against it is the same kind of code you would write for a real provider:

- accounts: anyone signs up with an email and creates projects, each with its own secret API key
- a payment with a hosted checkout page; any 16-digit card number pays
- signed webhooks with retries
- refunds, and payments that expire or that you close yourself
- idempotency keys, so a retried request never creates a second payment
- a dashboard for each project and an admin API to run the whole thing

## How a payment goes

```
Your app                          FakePay                          Buyer
  │ POST /v1/payments ──────────▶ │ creates pay_…                  │
  │ ◀──────────── checkoutUrl ─── │                                │
  │ redirect the buyer to checkoutUrl ─────────────────────────▶ │
  │                               │ ◀──── card on /checkout/pay_… │
  │                               │ ──── 303 to your successUrl ─▶ │
  │ ◀── POST webhook, signed ──── │  (retried until you answer 2xx)│
  │ check the signature, mark the order paid                       │
```

Trust the webhook, not the redirect: the buyer can close the tab before the redirect, and anyone can open a successUrl by hand.

## Run it

One repository, one folder per app: `apps/api` is the NestJS server, `apps/web` the React site (landing, docs,
dashboard, checkout). Commands run from the root.

```bash
docker compose up -d                 # Postgres on localhost:5435 (fakepay and fakepay_test), Mailpit on localhost:8025
npm install                          # installs every app in apps/
cp apps/api/.env.example apps/api/.env   # fill in the values below
npm run migrate:deploy -w @fakepay/api
npm run dev:api                      # API on http://localhost:4000
npm run dev:web                      # site on http://localhost:5173, sends /api, /v1, /admin to the API
```

While working on the site, set `PUBLIC_URL=http://localhost:5173`: that's the address you open, so the login cookie,
the Origin check, checkout links and reset links all point at Vite. In production one server does both: the API serves
the built site (`npm run build`), so `PUBLIC_URL` is that server's address.

| Variable | What it is |
|---|---|
| `DATABASE_URL` | Postgres for FakePay only. Locally: `postgresql://postgres:postgres@localhost:5435/fakepay` |
| `PUBLIC_URL` | Address buyers open in the browser, e.g. `https://fakepay.onrender.com` |
| `ADMIN_TOKEN` | Token for the admin API, at least 24 random characters |
| `BREVO_API_KEY` | Sends emails (password resets) through Brevo's HTTP API. Wins over `SMTP_URL` |
| `SMTP_URL` | Sends emails over SMTP, e.g. Mailpit: `smtp://localhost:1025`. Without this and `BREVO_API_KEY`, emails only go to the log |
| `MAIL_FROM` | Sender, default `FakePay <no-reply@fakepay.local>` |
| `AUTH_RATE_LIMIT` | Sign up, log in and reset attempts per minute from one address, default `10` |
| `PORT` | Default `4000` |

Random values: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.

| Where | What |
|---|---|
| `/docs` | Docs: guides and the API reference for your server |
| `/v1/*` | API for your server, with the secret key |
| `/api/*` | API for FakePay's own web app: accounts, dashboard, checkout. Session cookie, same site only |
| `/admin/*` | Admin API, with `ADMIN_TOKEN` |
| `/checkout/:id` | Checkout page buyers see |
| Anything else | The site: landing, docs, log in, dashboard |

Emails sent locally (password resets) show up in Mailpit: http://localhost:8025.

### Docker

```bash
docker build -t fakepay .
docker run -p 4000:4000 --env-file apps/api/.env fakepay
```

The image has only the API. The container applies new migrations on start, then runs the server.
Locally `npm run build` and `npm run start:prod -w @fakepay/api` serve the built site from the API too.

## Deploy

Free setup: the site on Vercel, the API on Render, the database on Neon, emails through Brevo.
The site forwards `/api` and `/v1` to Render (`apps/web/vercel.json`), so for the browser everything is one address:
the login cookie and the Origin check work as they do locally.

1. **Neon.** Create a project and copy the connection string (the direct one, not `-pooler`), with `?sslmode=require`.
2. **Brevo.** Senders → add your email and confirm it, then SMTP & API → API keys → create one. FakePay sends through
   Brevo's HTTP API, because free Render blocks SMTP ports. No domain needed, up to 300 emails a day:
   `BREVO_API_KEY=xkeysib-…`, `MAIL_FROM=FakePay <the email you confirmed>`.
3. **Render.** New → Blueprint → this repo. It reads `render.yaml` and asks for `DATABASE_URL`, `PUBLIC_URL`, `BREVO_API_KEY` and `MAIL_FROM`;
   `ADMIN_TOKEN` is generated (see it in the service's Environment). Keep the service name `fakepay-api`: the site forwards to
   `https://fakepay-api.onrender.com`. If Render gives another address, change it in `apps/web/vercel.json`.
4. **Vercel.** New project → this repo → Root Directory `apps/web`. Vite is detected, nothing else to set.
5. Put the Vercel address (e.g. `https://fakepay.vercel.app`) into Render's `PUBLIC_URL`: checkout and reset links point there.

Both deploy from `main` on their own: Render after the GitHub CI passes, and only when `apps/api` changed; Vercel only when `apps/web` changed.
The free Render service sleeps after 15 minutes without requests, so the first API call after a pause takes about a minute.

## Connect a project

### 1. Create a project

Sign up, then create a project in the dashboard. You get a secret key (`sk_test_…`), **shown only once**, and a webhook secret (`whsec_…`).
Put both into your project's `.env`.

Or straight on the database, for an account that already exists:

```bash
npm run project -w @fakepay/api -- create --email you@example.com --name "My Shop" --webhook-url https://api.myshop.dev/payments/webhook
```

The script also has `set-webhook`, `rotate-key` and `list`.

| Admin API | |
|---|---|
| `GET /admin/users` | All users, with how many projects each has |
| `GET /admin/projects` | All projects |
| `POST /admin/projects` | New project with keys: `{ "userId": "usr_…", "name": "My Shop", "webhookUrl": "…" }` |
| `PATCH /admin/projects/:id` | Rename, or change `webhookUrl` (`null` turns webhooks off) |
| `POST /admin/projects/:id/rotate-key` | New secret key; the old one stops working at once |
| `POST /admin/projects/:id/rotate-webhook-secret` | New webhook secret |

### 2. Create a payment and send the buyer to it

Every request from your server: `Authorization: Bearer sk_test_…`. Amounts are in minor units: `45000` is 450.00.

```http
POST /v1/payments
Idempotency-Key: order-3f2b8c1e
Content-Type: application/json

{
  "amount": 45000,
  "currency": "UAH",
  "orderReference": "5D3E0A9B",
  "description": "Arrival, 2 tickets",
  "successUrl": "https://myshop.dev/orders/3f2b8c1e?paid=1",
  "cancelUrl": "https://myshop.dev/orders/3f2b8c1e",
  "expiresAt": "2026-12-04T12:15:00.000Z",
  "metadata": { "orderId": "3f2b8c1e-…" }
}
```

Redirect the buyer to `checkoutUrl` from the answer. Afterwards they come back to `successUrl` or `cancelUrl` with `?payment_id=pay_…` added.

- `currency`: `UAH`, `USD` or `EUR`.
- `expiresAt`: optional, default in 30 minutes, at most 24 hours ahead. Set it to the end of your own hold (seats, stock).
- `metadata`: up to 20 string values, sent back in every webhook.
- `Idempotency-Key`: optional. The same key returns the same payment. The same key with another amount, currency or order reference is `409`.

### 3. Handle webhooks

FakePay sends `POST` to your webhook URL:

```json
{
  "id": "evt_…",
  "object": "event",
  "type": "payment.succeeded",
  "createdAt": "2026-12-04T12:03:41.120Z",
  "data": { "payment": { "id": "pay_…", "status": "succeeded", "orderReference": "5D3E0A9B", "metadata": { … }, … } }
}
```

| Event | When |
|---|---|
| `payment.succeeded` | The buyer paid |
| `payment.expired` | Time ran out before paying, or you closed it with `POST /v1/payments/:id/expire` |
| `payment.refunded` | You refunded it |
| `webhook.test` | You pressed "Send test webhook" or called `POST /v1/webhooks/test` |

Answer any `2xx`. Otherwise FakePay retries after 10 s, 30 s, 2 min, 10 min, 30 min, 1 h, 3 h and 6 h, then gives up
(you can resend it from the dashboard or with `POST /v1/events/:id/resend`).
So the same event can arrive twice, and events can arrive out of order:
skip event ids you have already handled, and act on `data.payment.status`, not only on the event type.

Every webhook has `FakePay-Event-Id` and `FakePay-Signature: t=<unix seconds>,v1=<hex>` headers.
`v1` is HMAC-SHA256 of `"<t>.<raw body>"` with your webhook secret. Check it on the **raw** body, before parsing JSON:

```ts
import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyFakePaySignature(rawBody: string, header: string, secret: string, toleranceSeconds = 300): boolean {
    const parts = Object.fromEntries(header.split(',').map((part) => part.split('=')));
    const timestamp = Number(parts.t);
    if (!Number.isInteger(timestamp) || !parts.v1) return false;
    if (Math.abs(Date.now() / 1000 - timestamp) > toleranceSeconds) return false;

    const expected = Buffer.from(createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex'), 'hex');
    const received = Buffer.from(parts.v1, 'hex');
    return expected.length === received.length && timingSafeEqual(expected, received);
}
```

The time check stops someone from replaying a webhook they captured earlier.

### When the buyer cancels

The "Back" link on the checkout page sends the buyer to `cancelUrl`; the payment stays open until `expiresAt`.
If your app cancels the order, close the payment too, so the old checkout link can't be paid:

```http
POST /v1/payments/pay_…/expire
```

A paid payment can't be expired (`409`); refund it instead.

### API for your server

| | |
|---|---|
| `POST /v1/payments` | Create a payment |
| `GET /v1/payments` | Your payments, newest first. `?status=`, `?orderReference=`, `?page=`, `?limit=` |
| `GET /v1/payments/:id` | One payment |
| `POST /v1/payments/:id/expire` | Close a `pending` payment; expiring again returns the expired payment |
| `POST /v1/payments/:id/refund` | Refund a `succeeded` payment in full; refunding again returns the refunded payment |
| `GET /v1/events` | Your events with delivery state. `?type=`, `?delivery=pending\|delivered\|failed` |
| `GET /v1/events/:id` | One event |
| `POST /v1/events/:id/resend` | Send it again, starting the retries over |
| `POST /v1/webhooks/test` | Send a `webhook.test` event |
| `GET /v1/project` | Your project |
| `PATCH /v1/project` | `{ "webhookUrl": "…" }`, or `null` to stop webhooks |

A payment's `status`: `pending` → `succeeded` → `refunded`, or `pending` → `expired`.

## Cards

FakePay is fake: any 16 digits pay, with any future expiry (`MM / YY`) and any 3-digit CVC. The name is optional.
Nothing is declined. Card numbers and CVCs are never stored, only the brand and the last 4 digits.

## Accounts and the dashboard

Anyone can sign up with an email and a password (at least 8 characters). One account has up to 20 projects.

- Logins are sessions in the database, kept in an HttpOnly cookie for 30 days; logging out ends the session.
- Forgot your password: FakePay emails a link that works once, for 30 minutes. Setting a new password logs out every other device.
- Sign up, log in and reset are limited per address (`AUTH_RATE_LIMIT`).

The dashboard shows each project's payments, each payment with its webhooks, refunds, the webhook log with resend and "Send test webhook",
and the project's keys.

## Development

```bash
npm test             # unit tests
npm run test:e2e     # end-to-end tests, need `docker compose up -d`
npm run lint         # both apps
npm run build        # both apps; the API serves apps/web/dist when it exists
```

## How it works inside

- The site is React with Vite, React Router and React Query, deployed on Vercel. Vercel forwards the API paths to Render.
- NestJS, Prisma and Postgres. No Redis: webhooks wait in a `webhook_events` table (an outbox) and a loop sends them.
- An event is saved in the same transaction as the change it describes, so there is never a paid payment without its event.
- The delivery and expiry loops claim rows with `FOR UPDATE SKIP LOCKED`, so several FakePay instances can run without sending one event twice.
- Paying locks the payment row, so a double click charges once.
- API keys, session tokens and reset tokens are stored only as sha256 hashes; passwords as argon2 hashes; the admin token is compared in constant time.
- The web app's API (`/api/*`) answers only requests from FakePay's own site: unsafe methods with another `Origin` get `403`.
