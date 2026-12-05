# FakePay

A fake payment provider that behaves like a real one, without real money.

Use it in any project that needs a checkout but can't take real payments: pet projects, demos, test environments.
It works the way Stripe or WayForPay do, so the code you write against it is the same kind of code you would write for a real provider:

- a secret API key per project (merchant)
- a payment with a hosted checkout page and test cards
- signed webhooks with retries
- refunds and payments that expire
- idempotency keys, so a retried request never creates a second payment
- a dashboard for each merchant and an admin API to run the whole thing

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

One repository, one folder per app: `apps/api` is the NestJS server. Commands run from the root.

```bash
docker compose up -d                 # Postgres on localhost:5435 (databases fakepay and fakepay_test)
npm install                          # installs every app in apps/
cp apps/api/.env.example apps/api/.env   # fill in the values below
npm run migrate:deploy -w @fakepay/api
npm run dev:api                      # http://localhost:4000
```

| Variable | What it is |
|---|---|
| `DATABASE_URL` | Postgres for FakePay only. Locally: `postgresql://postgres:postgres@localhost:5435/fakepay` |
| `PUBLIC_URL` | Address buyers open in the browser, e.g. `https://fakepay.onrender.com` |
| `ADMIN_TOKEN` | Token for the admin API, at least 24 random characters |
| `SESSION_SECRET` | Signs dashboard logins, at least 32 random characters |
| `PORT` | Default `4000` |

Random values: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.

| Where | What |
|---|---|
| `/docs` | API reference (Swagger) |
| `/dashboard` | Merchant dashboard, log in with a secret key |
| `/checkout/:id` | Hosted checkout page buyers see |

### Docker

```bash
docker build -t fakepay .
docker run -p 4000:4000 --env-file apps/api/.env fakepay
```

The container applies new migrations on start, then runs the server. Any host with a free Postgres works,
for example Render or Koyeb for the app and Neon for the database.

## Connect a project

### 1. Create a merchant

With the admin API:

```http
POST /admin/merchants
Authorization: Bearer <ADMIN_TOKEN>
Content-Type: application/json

{ "name": "My Shop", "webhookUrl": "https://api.myshop.dev/payments/webhook" }
```

The answer has `secretKey` (`sk_test_…`) and `webhookSecret` (`whsec_…`). **They are shown only once.** Put them into your project's `.env`.

Or straight on the database, without the server running:

```bash
npm run merchant -w @fakepay/api -- create --name "My Shop" --webhook-url https://api.myshop.dev/payments/webhook
```

| Admin API | |
|---|---|
| `GET /admin/merchants` | All merchants |
| `POST /admin/merchants` | New merchant with keys |
| `PATCH /admin/merchants/:id` | Rename, or change `webhookUrl` (`null` turns webhooks off) |
| `POST /admin/merchants/:id/rotate-key` | New secret key; the old one and dashboard logins stop working |
| `POST /admin/merchants/:id/rotate-webhook-secret` | New webhook secret |

The `merchant` script has the same commands: `create`, `set-webhook`, `rotate-key`, `list`.

### 2. Create a payment and send the buyer to it

Every merchant request: `Authorization: Bearer sk_test_…`. Amounts are in minor units: `45000` is 450.00.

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
- `expiresAt`: optional, default in 30 minutes, at most 24 hours ahead.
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
| `payment.failed` | A card was declined; the payment is still `pending`, the buyer can try another card |
| `payment.expired` | Time ran out before paying |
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

### Merchant API

| | |
|---|---|
| `POST /v1/payments` | Create a payment |
| `GET /v1/payments` | Your payments, newest first. `?status=`, `?orderReference=`, `?page=`, `?limit=` |
| `GET /v1/payments/:id` | One payment |
| `POST /v1/payments/:id/refund` | Refund a `succeeded` payment in full; refunding again returns the refunded payment |
| `GET /v1/events` | Your events with delivery state. `?type=`, `?delivery=pending\|delivered\|failed` |
| `GET /v1/events/:id` | One event |
| `POST /v1/events/:id/resend` | Send it again, starting the retries over |
| `POST /v1/webhooks/test` | Send a `webhook.test` event |
| `GET /v1/account` | Your account |
| `PATCH /v1/account` | `{ "webhookUrl": "…" }`, or `null` to stop webhooks |

A payment's `status`: `pending` → `succeeded` → `refunded`, or `pending` → `expired`.

## Test cards

Any future expiry date, any CVC, any name.

| Card | Result |
|---|---|
| `4242 4242 4242 4242` | Succeeds (Visa) |
| `5555 5555 5555 4444` | Succeeds (Mastercard) |
| `4000 0000 0000 0002` | Declined: `card_declined` |
| `4000 0000 0000 9995` | Declined: `insufficient_funds` |
| `4000 0000 0000 0069` | Declined: `expired_card` |

Any other valid card number is declined. Card numbers and CVCs are never stored, only the brand and the last 4 digits.

## Dashboard

`/dashboard`, log in with a merchant's secret key:

- payments with filters, and each payment with its card attempts and webhooks
- refunds
- webhook log: what was sent, what your server answered, retries; resend and "Send test webhook"
- webhook URL and signing secret

Logins last 8 hours and end when the key is rotated.

## Development

```bash
npm test             # unit tests
npm run test:e2e     # end-to-end tests, need `docker compose up -d`
npm run lint
```

## How it works inside

- NestJS, Prisma and Postgres. No Redis: webhooks wait in a `webhook_events` table (an outbox) and a loop sends them.
- An event is saved in the same transaction as the change it describes, so there is never a paid payment without its event.
- The delivery and expiry loops claim rows with `FOR UPDATE SKIP LOCKED`, so several FakePay instances can run without sending one event twice.
- Paying locks the payment row, so a double click charges once.
- API keys are stored only as sha256 hashes; the admin token is compared in constant time.
