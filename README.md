# FakePay

A fake payment provider that behaves like a real one, without real money.

Built for Ticketember (a cinema booking app) so its checkout goes through the same steps as with Stripe or WayForPay:
the shop creates a payment with a secret key, the buyer pays on FakePay's own page with a test card,
and FakePay tells the shop the result with a signed webhook, retrying until the shop answers.

## How a payment goes

```
Shop (Ticketember)                FakePay                         Buyer
  │ POST /v1/payments ──────────▶ │ creates pay_…                 │
  │ ◀──────────── checkoutUrl ─── │                               │
  │ redirect buyer to checkoutUrl ─────────────────────────────▶ │
  │                               │ ◀──── card on /checkout/pay_… │
  │                               │ ──── 303 to successUrl ─────▶ │
  │ ◀── POST webhook, signed ──── │  (retries until 2xx)          │
  │ checks signature, marks the order paid                        │
```

The webhook, not the redirect, is what tells the shop the payment went through:
the buyer can close the tab before the redirect, and anyone can open a successUrl by hand.

## Run locally

```bash
npm install
cp .env.example .env              # set DATABASE_URL to an empty Postgres database
npx prisma migrate deploy
npm run merchant -- create --name Ticketember --webhook-url http://localhost:3001/payments/webhook
npm run start:dev
```

`merchant create` prints `FAKEPAY_SECRET_KEY` and `FAKEPAY_WEBHOOK_SECRET` once. Put them into the shop's `.env`.

| Command | What it does |
|---|---|
| `npm run merchant -- create --name <name> [--webhook-url <url>]` | New merchant with fresh keys |
| `npm run merchant -- set-webhook --id <acct_…> --url <url>` | Change where webhooks go |
| `npm run merchant -- list` | Merchants, key prefixes and webhook URLs |
| `npm test` / `npm run test:e2e` | Unit / end-to-end tests (e2e needs the `fakepay_test` database, see `vitest.config.e2e.ts`) |

API docs (Swagger): `http://localhost:4000/docs`.

## API

Every request: `Authorization: Bearer sk_test_…`. Amounts are in minor units: `45000` is 450.00.

### Create a payment

```http
POST /v1/payments
Idempotency-Key: order-3f2b8c1e
Content-Type: application/json

{
  "amount": 45000,
  "currency": "UAH",
  "orderReference": "5D3E0A9B",
  "description": "Arrival, 2 tickets",
  "successUrl": "https://ticketember.app/orders/3f2b8c1e?paid=1",
  "cancelUrl": "https://ticketember.app/orders/3f2b8c1e",
  "expiresAt": "2026-12-04T12:15:00.000Z",
  "metadata": { "orderId": "3f2b8c1e-…" }
}
```

Answer: the payment with `checkoutUrl`. Send the buyer there.

- `currency`: `UAH`, `USD` or `EUR`.
- `expiresAt`: optional, default in 30 minutes, at most 24 hours ahead. After it the payment is `expired`.
- `metadata`: up to 20 string values, sent back in every webhook.
- `Idempotency-Key`: optional. The same key returns the same payment instead of a second one, so a retry after a timeout is safe. The same key with a different amount, currency or order reference is `409`.

### Other endpoints

| | |
|---|---|
| `GET /v1/payments/:id` | One of your payments |
| `POST /v1/payments/:id/refund` | Refund a `succeeded` payment in full. Refunding again returns the refunded payment. |

A payment's `status`: `pending` → `succeeded` → `refunded`, or `pending` → `expired`.
A declined card keeps it `pending` (the buyer can try another card) and sets `failureCode`.

## Test cards

Any future expiry date, any CVC, any name.

| Card | Result |
|---|---|
| `4242 4242 4242 4242` | Succeeds (Visa) |
| `5555 5555 5555 4444` | Succeeds (Mastercard) |
| `4000 0000 0000 0002` | Declined: `card_declined` |
| `4000 0000 0000 9995` | Declined: `insufficient_funds` |
| `4000 0000 0000 0069` | Declined: `expired_card` |

Any other valid card number is declined. Card numbers and CVCs are never stored, only the brand and last 4 digits.

## Webhooks

FakePay sends `POST` to the merchant's webhook URL:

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
| `payment.failed` | A card was declined; the payment is still `pending` |
| `payment.expired` | Time ran out before paying |
| `payment.refunded` | The merchant refunded it |

Headers: `FakePay-Event-Id` and `FakePay-Signature: t=<unix seconds>,v1=<hex>`,
where `v1` is HMAC-SHA256 of `"<t>.<raw body>"` with the webhook secret.

Answer any `2xx` to confirm. Otherwise FakePay retries after 10 s, 30 s, 2 min, 10 min, 30 min, 1 h, 3 h and 6 h, then gives up.
That means the same event can arrive more than once, and events can arrive out of order:
use the event `id` to skip duplicates and look at `data.payment.status`, not just the event type.

### Checking the signature (Node.js)

Sign the **raw** body as it arrived, not a re-serialized object.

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

## How it works inside

- NestJS, Prisma and Postgres. No Redis: webhooks wait in a `webhook_events` table (an outbox) and a loop sends them.
- An event is saved in the same transaction as the change it describes, so there is never a paid payment without its event.
- The delivery and expiry loops claim rows with `FOR UPDATE SKIP LOCKED`, so several FakePay instances can run without sending one event twice.
- Paying locks the payment row, so a double click charges once.
- API keys are stored only as sha256 hashes.
