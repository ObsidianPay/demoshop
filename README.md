# Meridian Supply Co. — Obsidian Pay demo shop

Demo merchant store for **demoshop.obsidianpay.bz** demonstrating everything
Obsidian Pay offers a web merchant today:

- **Embedded SDK checkout (the web flow):** Hyperswitch `HyperLoader.js`
  elements with the publishable key; server creates the intent with the
  secret key **and the full cart as `order_details`**. “Pay with Obsidian”
  bridges to the hosted page through the router (gateway-internal), then
  returns to the shop.
- **Return handling:** GET redirect parameters (+ signed HMAC-SHA512
  verification), form-POST tolerance, server-side reconciliation.
- **Webhooks:** Hyperswitch outgoing events (HMAC-SHA512 with the merchant
  signing key), recorded and applied.
- **Admin demo:** S3-presigned product image uploads, order inspection,
  Hyperswitch refunds/capture/retrieve.
- **Stack:** Vue 3 + Vite + Pinia + Tailwind v4 + shadcn-vue (CLI-generated
  components), Express server with **CQRS** layout
  (`server/repositories|commands|queries|integrations`), Postgres, S3.

Full integration documentation: [`../docs/integration.md`](../docs/integration.md).

## Run

```bash
cp .env.example .env   # fill in keys — see ../docs/integration.md §8
docker compose up -d --build          # http://localhost:5511
# or locally:
npm install
npm run dev:full                      # API :5511 + Vite :5173
```

- **Port 5511** (8080 is taken on the host). Reverse-proxy
  `demoshop.obsidianpay.bz` → `http://127.0.0.1:5511`.
- **Return URL:** `https://demoshop.obsidianpay.bz/checkout/return`
  (derived from `PUBLIC_BASE_URL`).
- Mobile-first UI, usable from 320px wide.

## Layout

```
src/            Vue SPA (views: shop, product, cart, checkout, return, order, admin)
server/
  index.mjs     HTTP wiring only (composition root)
  config.mjs    env
  db/           pool + schema
  repositories/ all SQL (products, orders, webhook events)
  commands/     write use-cases (orders, intents, refunds, webhooks…)
  queries/      read use-cases (catalogue, orders, config, health)
  integrations/ Hyperswitch client, S3
  services/     signature helpers
```
