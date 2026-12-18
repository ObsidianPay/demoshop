# Meridian Supply Co. — an Obsidian Pay demo store

A small, complete online store that takes payments with [Obsidian Pay](https://obsidianpay.bz).
It runs at **demoshop.obsidianpay.bz** so anyone can see what buying from a shop that takes
Obsidian Pay is like, and developers can read how it's built.

It runs on the [Obsidian Pay sandbox](https://sandbox.obsidianpay.bz): no money moves and nothing
is shipped. Pay with any card number and name, and the code `123456` (`000000` declines, `999999`
times out). `STORE_MODE=live` is only for a real store with live keys.

## What it shows

**For shoppers:** a catalogue with search, categories and sorting; product pages; a cart; a
checkout with Pay with Obsidian; a confirmation page; and an order page with its status.

**For developers:** every part of an Obsidian Pay integration, done properly:

| Step | Where |
| --- | --- |
| Create the order from the shop's own prices (never the browser's) | `server/commands/createOrder.mjs` |
| Create the payment with the secret API key, with the cart as `order_details` | `server/commands/createPaymentIntent.mjs` |
| Show the payment form with the web SDK, the publishable key and the `client_secret` | `src/views/CheckoutView.vue` |
| On return, check the signature, then read the payment itself (the URL can be edited) | `server/commands/handleReturn.mjs` |
| Accept webhooks only with a valid `X-Webhook-Signature-512` | `server/commands/recordWebhook.mjs` |
| Take stock once, when an order is paid | `server/repositories/orders.mjs` |
| Refund all or part of an order, tracked per refund | `server/commands/issueRefund.mjs` |

Each order's page has a **Behind the scenes** panel listing what the server did for it: payment
created, customer returned, signature checked, webhook received, status changes, refunds. The
`/about` page explains the flow, with links to these files.

`/admin` (signed in with `DEMO_ADMIN_TOKEN`) lists orders and webhooks, issues refunds and adds
products, with images uploaded straight to S3.

## Run it

```bash
cp .env.example .env       # fill in the keys: see below
docker compose up -d --build                # http://localhost:5511
# or, for development:
npm install
npm run dev:full                            # server on :5511, Vite on :5173
```

| Setting | What it is |
| --- | --- |
| `OBSIDIANPAY_SECRET_KEY` | Your API key, from the dashboard's **API keys** page. Server only |
| `OBSIDIANPAY_PUBLISHABLE_KEY` | The `pk_…` key. Sent to the browser for the payment form |
| `OBSIDIANPAY_SIGNING_KEY` | From **Settings → Payment settings**. Checks webhooks and returns |
| `PUBLIC_BASE_URL` | This shop's address. The return URL is `${PUBLIC_BASE_URL}/checkout/return` |
| `DATABASE_URL` | Postgres. Tables are created on start |

In the dashboard, set the webhook endpoint to `${PUBLIC_BASE_URL}/api/webhooks/obsidianpay`.

## Layout

```
src/                 Vue 3 storefront (Vite, Pinia, Tailwind, shadcn-vue)
  views/             home, shop, product, cart, checkout, return, order, about, admin
  components/        header, cart drawer, order summary, behind-the-scenes log
server/
  index.mjs          HTTP wiring only
  commands/          writes: orders, payments, the return, webhooks, refunds
  queries/           reads: catalogue, orders, config
  repositories/      all SQL
  integrations/      the Obsidian Pay Payments API, S3
```

The integration guide is at
[obsidianpay.github.io/core-docs/merchants/online-payments](https://obsidianpay.github.io/core-docs/merchants/online-payments/).
