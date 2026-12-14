# FakePay

A fake payment provider for pet projects and demos — hosted checkout, signed webhooks, refunds and a dashboard, like Stripe or WayForPay, only the money is pretend.

![NestJS](https://img.shields.io/badge/NestJS-12-E0234E?logo=nestjs&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack%20Query-5-FF4154?logo=reactquery&logoColor=white)
![MDX](https://img.shields.io/badge/MDX-3-1B1F24?logo=mdx&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?logo=render&logoColor=black)
![Vercel](https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white)

**[Live site](https://fakepay-dev.vercel.app)** · **[Docs](https://fakepay-dev.vercel.app/docs)** · **[API reference](https://fakepay-dev.vercel.app/docs/api)** · **[Used by Ticketember](https://github.com/metwoOSha/TicketEmber_FE)**

## Try it

Sign up with any email, create a project and copy its two secrets into your app's `.env`. Your server creates a payment, the buyer pays on FakePay's checkout page with any 16-digit card number, and a signed webhook tells your server it's paid. No money moves and nothing is declined — never type a real card. The [Quickstart](https://fakepay-dev.vercel.app/docs/quickstart) takes about ten minutes.

## Screenshots

<p float="left">
  <img src="docs/screenshots/landing.png" width="49%" />
  <img src="docs/screenshots/checkout.png" width="49%" />
</p>

<p float="left">
  <img src="docs/screenshots/payments.png" width="49%" />
  <img src="docs/screenshots/payment.png" width="49%" />
</p>

<p float="left">
  <img src="docs/screenshots/docs-quickstart.png" width="49%" />
  <img src="docs/screenshots/docs-reference.png" width="49%" />
</p>

<p float="left">
  <img src="docs/screenshots/webhooks.png" width="49%" />
  <img src="docs/screenshots/projects-keys.png" width="49%" />
</p>

**On a phone**

<p float="left">
  <img src="docs/screenshots/phone-landing.png" width="24%" />
  <img src="docs/screenshots/phone-checkout.png" width="24%" />
  <img src="docs/screenshots/phone-payments.png" width="24%" />
  <img src="docs/screenshots/phone-docs-reference.png" width="24%" />
</p>

<details>
<summary><b>Every other screen</b></summary>

**Site and docs**

<p float="left">
  <img src="docs/screenshots/landing-light.png" width="49%" />
  <img src="docs/screenshots/docs-home.png" width="49%" />
  <img src="docs/screenshots/docs-search.png" width="49%" />
  <img src="docs/screenshots/docs-webhooks.png" width="49%" />
  <img src="docs/screenshots/docs-framework.png" width="49%" />
  <img src="docs/screenshots/docs-light.png" width="49%" />
  <img src="docs/screenshots/not-found.png" width="49%" />
</p>

**Checkout**

<p float="left">
  <img src="docs/screenshots/checkout-light.png" width="49%" />
  <img src="docs/screenshots/checkout-paid.png" width="49%" />
  <img src="docs/screenshots/checkout-expired.png" width="49%" />
</p>

**Dashboard**

<p float="left">
  <img src="docs/screenshots/payments-light.png" width="49%" />
  <img src="docs/screenshots/payment-paid.png" width="49%" />
  <img src="docs/screenshots/project-switcher.png" width="49%" />
  <img src="docs/screenshots/settings.png" width="49%" />
  <img src="docs/screenshots/projects.png" width="49%" />
  <img src="docs/screenshots/projects-empty.png" width="49%" />
  <img src="docs/screenshots/projects-new.png" width="49%" />
  <img src="docs/screenshots/account.png" width="49%" />
</p>

**Auth**

<p float="left">
  <img src="docs/screenshots/login.png" width="49%" />
  <img src="docs/screenshots/login-errors.png" width="49%" />
  <img src="docs/screenshots/signup.png" width="49%" />
  <img src="docs/screenshots/forgot.png" width="49%" />
</p>

**Phone**

<p float="left">
  <img src="docs/screenshots/phone-menu.png" width="24%" />
  <img src="docs/screenshots/phone-docs.png" width="24%" />
  <img src="docs/screenshots/phone-docs-menu.png" width="24%" />
  <img src="docs/screenshots/phone-login.png" width="24%" />
  <img src="docs/screenshots/phone-checkout-light.png" width="24%" />
  <img src="docs/screenshots/phone-checkout-paid.png" width="24%" />
  <img src="docs/screenshots/phone-payment.png" width="24%" />
  <img src="docs/screenshots/phone-webhooks.png" width="24%" />
</p>

Full-page capture: [landing](docs/screenshots/landing-full.png).

</details>

## Highlights

- **Behaves like a real provider.** Secret API keys, a hosted checkout, payments that expire, refunds, idempotency keys and signed webhooks with retries — the code you write against FakePay is the same kind of code you'd write for Stripe, so switching later means swapping the client, not the flow.
- **Webhooks never get lost.** An event is saved in the same transaction as the change it describes (an outbox in the `webhook_events` table), so there is never a paid payment without its event. A loop delivers them and retries after 10 s, 30 s, 2 min, 10 min, 30 min, 1 h, 3 h and 6 h; any event can be resent from the dashboard or the API.
- **Safe to run more than once.** The delivery and expiry loops claim rows with `FOR UPDATE SKIP LOCKED`, so several instances never send one event twice, and paying locks the payment row, so a double click charges once. No Redis needed.
- **Signatures you can check.** Every webhook carries `FakePay-Signature: t=…,v1=…` — HMAC-SHA256 of the timestamp and the raw body — so a receiver can reject forged and replayed requests.
- **Docs written like a real provider's.** Guides, framework integrations (Next.js, NestJS, Express, Laravel, FastAPI, Spring Boot) and a full API reference, written in MDX. Code samples switch between cURL, Node.js, Python, PHP, Go, Java, C# and Ruby and remember the choice; search covers every page (`Ctrl K` or `/`).
- **Secrets stored as hashes.** API keys, session tokens and reset tokens are kept as sha256 hashes, passwords as argon2; the API key is shown once. The dashboard's own API (`/api/*`) answers only FakePay's site: unsafe methods with another `Origin` get `403`.
- **A dashboard for each project.** Payments with filters and order search, each payment with its webhooks and a refund button, the webhook log with resend and "Send test webhook", keys and webhook settings, and a switcher between projects.
- **Dark and light, desktop and phone.** The site, docs, dashboard and checkout all have both themes and real phone layouts.

## Stack

- **API:** NestJS 12, Prisma 7, PostgreSQL 16, argon2, Vitest (unit and e2e)
- **Web:** React 19, Vite 8, React Router 8, TanStack Query 5, Zustand 5, react-hook-form + Zod 4, CSS Modules
- **Docs:** MDX 3 with remark-gfm and frontmatter, Shiki for code highlighting
- **Tooling:** npm workspaces, oxlint, Prettier, `tsc --noEmit`, GitHub Actions
- **Hosting:** Vercel (site), Render (API), Neon (database), Brevo (emails)

## Project structure

```
apps/
├── api/                    # NestJS server
│   ├── prisma/             # schema split by model, migrations
│   ├── scripts/project.ts  # create projects and rotate keys straight on the database
│   ├── src/modules/        # auth, account, projects, payments, checkout, events, webhooks, dashboard, admin, mail, health
│   └── test/               # e2e tests against a real Postgres
└── web/                    # React site
    └── src/
        ├── base/           # pages: site/ (landing, docs), auth/, dashboard/, checkout/
        ├── content/docs/   # docs pages in MDX
        ├── components/     # shared UI
        ├── layout/         # site, auth, dashboard and account layouts
        ├── api/ hooks/     # fetch wrappers and TanStack Query hooks
        ├── store/          # Zustand: theme, docs tabs, docs search
        └── config/         # docs navigation, links
```

## Connect your app

Every request from your server sends `Authorization: Bearer sk_test_…`. Amounts are in minor units: `45000` is 450.00.

```ts
const res = await fetch(`${process.env.FAKEPAY_URL}/v1/payments`, {
    method: 'POST',
    headers: {
        Authorization: `Bearer ${process.env.FAKEPAY_KEY}`,
        'Idempotency-Key': `order-${order.id}`,
        'Content-Type': 'application/json',
    },
    body: JSON.stringify({
        amount: 45000,
        currency: 'UAH',
        orderReference: order.code,
        successUrl: `${APP_URL}/orders/${order.id}?paid=1`,
        cancelUrl: `${APP_URL}/orders/${order.id}`,
    }),
});
const { checkoutUrl } = await res.json();
```

Send the buyer to `checkoutUrl`, then mark the order paid when the `payment.succeeded` webhook arrives — trust the webhook, not the redirect. Everything else is in the docs: [Quickstart](https://fakepay-dev.vercel.app/docs/quickstart), [webhooks](https://fakepay-dev.vercel.app/docs/webhooks/receive), [signatures](https://fakepay-dev.vercel.app/docs/webhooks/signatures), [your framework](https://fakepay-dev.vercel.app/docs/frameworks/nextjs) and the [API reference](https://fakepay-dev.vercel.app/docs/api).

## Running locally

- Node.js 22+
- Docker, for Postgres and Mailpit

One repository, one folder per app. Commands run from the root.

```bash
docker compose up -d                     # Postgres on localhost:5435 (fakepay and fakepay_test), Mailpit on localhost:8025
npm install                              # installs every app in apps/
cp apps/api/.env.example apps/api/.env   # fill in the values below
npm run migrate:deploy -w @fakepay/api
npm run dev:api                          # API on http://localhost:4000
npm run dev:web                          # site on http://localhost:5173, sends /api, /v1, /admin to the API
```

While working on the site, set `PUBLIC_URL=http://localhost:5173`: that's the address you open, so the login cookie, the Origin check, checkout links and reset links all point at Vite. Emails sent locally (password resets) show up in Mailpit: http://localhost:8025.

**Environment variables** (`apps/api/.env`):

| Variable          | Description                                                                                                                |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`    | Postgres for FakePay only. Locally: `postgresql://postgres:postgres@localhost:5435/fakepay`                                |
| `PUBLIC_URL`      | Address buyers open in the browser, e.g. `https://fakepay-dev.vercel.app`                                                  |
| `ADMIN_TOKEN`     | Token for the admin API, at least 24 random characters                                                                     |
| `BREVO_API_KEY`   | Sends emails (password resets) through Brevo's HTTP API. Wins over `SMTP_URL`                                              |
| `SMTP_URL`        | Sends emails over SMTP, e.g. Mailpit: `smtp://localhost:1025`. Without this and `BREVO_API_KEY`, emails only go to the log |
| `MAIL_FROM`       | Sender, default `FakePay <no-reply@fakepay.local>`                                                                         |
| `AUTH_RATE_LIMIT` | Sign up, log in and reset attempts per minute from one address, default `10`                                               |
| `PORT`            | Default `4000`                                                                                                             |

Random values: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.

**Paths:**

| Where           | What                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------- |
| `/docs`         | Guides and the API reference                                                              |
| `/v1/*`         | API for your server, with the secret key                                                  |
| `/api/*`        | API for FakePay's own site: accounts, dashboard, checkout. Session cookie, same site only |
| `/admin/*`      | Admin API, with `ADMIN_TOKEN`                                                             |
| `/checkout/:id` | Checkout page buyers see                                                                  |

**Projects without the dashboard**, straight on the database for an account that already exists:

```bash
npm run project -w @fakepay/api -- create --email you@example.com --name "My Shop" --webhook-url https://api.myshop.dev/payments/webhook
```

The script also has `set-webhook`, `rotate-key` and `list`.

## Tests & checks

```bash
npm test             # unit tests
npm run test:e2e     # end-to-end tests, need `docker compose up -d`
npm run lint         # oxlint, both apps
npm run build        # both apps; the API serves apps/web/dist when it exists
```

GitHub Actions runs all of them on every push, against a Postgres service.

## Deploy

Free setup: the site on Vercel, the API on Render, the database on Neon, emails through Brevo. The site forwards `/api` and `/v1` to Render (`apps/web/vercel.json`), so for the browser everything is one address: the login cookie and the Origin check work as they do locally.

1. **Neon.** Create a project and copy the connection string (the direct one, not `-pooler`), with `?sslmode=require`.
2. **Brevo.** Senders → add your email and confirm it, then SMTP & API → API keys → create one. FakePay sends through Brevo's HTTP API, because free Render blocks SMTP ports: `BREVO_API_KEY=xkeysib-…`, `MAIL_FROM=FakePay <the email you confirmed>`. In Settings → Security → Authorized IPs, turn off blocking for API keys: Render's outgoing address changes.
3. **Render.** New → Blueprint → this repo. It reads `render.yaml` and asks for `DATABASE_URL`, `PUBLIC_URL`, `BREVO_API_KEY` and `MAIL_FROM`; `ADMIN_TOKEN` is generated. Keep the service name `fakepay-api`: the site forwards to `https://fakepay-api.onrender.com`. If Render gives another address, change it in `apps/web/vercel.json`.
4. **Vercel.** New project → this repo → Root Directory `apps/web`. Vite is detected, nothing else to set.
5. Put the Vercel address into Render's `PUBLIC_URL`: checkout and reset links point there.

Both deploy from `main` on their own: Render after CI passes and only when `apps/api` changed, Vercel only when `apps/web` changed. The free Render service sleeps after 15 minutes without requests, so the first API call after a pause takes about a minute.

**Docker:** `docker build -t fakepay .` and `docker run -p 4000:4000 --env-file apps/api/.env fakepay`. The image has only the API; it applies new migrations on start.
