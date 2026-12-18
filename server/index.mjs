/**
 * Meridian Supply Co. — a demo store that takes payments with Obsidian Pay.
 *
 *   repositories/  all SQL (products, orders, refunds, events)
 *   commands/      writes: orders, payments, the return, webhooks, refunds
 *   queries/       reads: catalogue, orders, config, health
 *   integrations/  the Obsidian Pay Payments API, S3
 * This file only wires HTTP to them.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import express from "express";

import { createOrder } from "./commands/createOrder.mjs";
import { createPaymentIntent } from "./commands/createPaymentIntent.mjs";
import { createProduct, presignProductImage } from "./commands/createProduct.mjs";
import { handleReturn } from "./commands/handleReturn.mjs";
import { issueRefund } from "./commands/issueRefund.mjs";
import { reconcileByNumber } from "./commands/reconcileOrder.mjs";
import { recordWebhook } from "./commands/recordWebhook.mjs";
import { cfg, paymentsConfigured } from "./config.mjs";
import { pool } from "./db/pool.mjs";
import { initSchema } from "./db/schema.mjs";
import { s3Configured } from "./integrations/s3.mjs";
import { getProduct, listProducts } from "./queries/catalog.mjs";
import { getOrderEvents, listOrders, listWebhookEvents, publicOrder } from "./queries/orders.mjs";
import { health, publicConfig } from "./queries/system.mjs";
import { OrdersRepository } from "./repositories/orders.mjs";
import { ProductsRepository } from "./repositories/products.mjs";
import { WebhookEventsRepository } from "./repositories/webhookEvents.mjs";
import { safeEqual } from "./services/signatures.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const deps = pool
  ? { products: new ProductsRepository(pool), orders: new OrdersRepository(pool), events: new WebhookEventsRepository(pool) }
  : null;

const app = express();
app.disable("x-powered-by");

// Webhooks need the raw body for the signature, so they're registered before the JSON parser.
const webhook = async (req, res) => {
  try {
    if (!deps) return res.json({ received: true });
    const raw = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : "";
    res.json(await recordWebhook(deps, raw, req.header("x-webhook-signature-512") || ""));
  } catch (e) { fail(res, e); }
};
const rawJson = express.raw({ type: "*/*", limit: "1mb" });
app.post("/api/webhooks/obsidianpay", rawJson, webhook);
app.post("/api/webhooks/hyperswitch", rawJson, webhook); // the address used before; still accepted

app.use(express.json({ limit: "256kb" }));
app.use(express.urlencoded({ extended: false, limit: "64kb" }));

function fail(res, err, fallback = 502) {
  const status = err.status >= 400 && err.status < 600 ? err.status : fallback;
  console.error("[error]", err.message, err.payload ? JSON.stringify(err.payload) : "");
  res.status(status).json({ error: err.code || "request_failed", message: err.message });
}
const wrap = (fn) => async (req, res) => { try { await fn(req, res); } catch (e) { fail(res, e); } };
function needDb(res) {
  if (deps) return true;
  res.status(503).json({ error: "database_not_configured", message: "The shop's database isn't set up." });
  return false;
}
function needAdmin(req, res) {
  if (!cfg.adminToken) { res.status(503).json({ error: "admin_disabled", message: "DEMO_ADMIN_TOKEN isn't set." }); return false; }
  if (!safeEqual(req.header("x-admin-token") || "", cfg.adminToken)) {
    res.status(401).json({ error: "unauthorized", message: "Wrong admin token." });
    return false;
  }
  return needDb(res);
}

// --- Shop --------------------------------------------------------------------------------
app.get("/api/health", wrap(async (_req, res) => res.json(await health())));
app.get("/api/config", (_req, res) => res.json(publicConfig()));
app.get("/api/products", wrap(async (req, res) => {
  if (!needDb(res)) return;
  res.json(await listProducts(deps, { category: req.query.category, query: req.query.q, sort: req.query.sort }));
}));
app.get("/api/products/:slug", wrap(async (req, res) => {
  if (!needDb(res)) return;
  const product = await getProduct(deps, req.params.slug);
  if (!product) return res.status(404).json({ error: "not_found", message: "We couldn't find that product." });
  res.json(product);
}));

// --- Orders and payment ------------------------------------------------------------------
app.post("/api/orders", wrap(async (req, res) => {
  if (!needDb(res)) return;
  res.status(201).json(publicOrder(await createOrder(deps, req.body || {})));
}));
app.get("/api/orders/:orderNumber", wrap(async (req, res) => {
  if (!needDb(res)) return;
  const order = req.query.refresh
    ? await reconcileByNumber(deps, req.params.orderNumber)
    : await deps.orders.getByNumber(req.params.orderNumber);
  if (!order) return res.status(404).json({ error: "not_found", message: "We couldn't find that order." });
  res.json(publicOrder(order));
}));
app.get("/api/orders/:orderNumber/events", wrap(async (req, res) => {
  if (!needDb(res)) return;
  const events = await getOrderEvents(deps, req.params.orderNumber);
  if (!events) return res.status(404).json({ error: "not_found", message: "We couldn't find that order." });
  res.json({ events });
}));
app.post("/api/orders/:orderNumber/payment", wrap(async (req, res) => {
  if (!needDb(res)) return;
  res.json(await createPaymentIntent(deps, { orderNumber: req.params.orderNumber }));
}));
app.post("/api/checkout/return", wrap(async (req, res) => {
  if (!needDb(res)) return;
  const { order, signature } = await handleReturn(deps, req.body?.params || {});
  if (!order) return res.status(404).json({ error: "not_found", message: "We couldn't find that order." });
  res.json({ order: publicOrder(order), signature });
}));

// A return delivered as a form POST: turn it into the page's GET.
app.post("/checkout/return", (req, res) => {
  const params = new URLSearchParams({ ...(req.query || {}), ...(req.body || {}) });
  res.redirect(303, `/checkout/return?${params}`);
});

// --- Admin (token-gated) -----------------------------------------------------------------
app.post("/api/uploads/presign", wrap(async (req, res) => {
  if (!needAdmin(req, res)) return;
  res.json(await presignProductImage(req.body || {}));
}));
app.post("/api/admin/products", wrap(async (req, res) => {
  if (!needAdmin(req, res)) return;
  res.status(201).json(await createProduct(deps, req.body || {}));
}));
app.get("/api/admin/orders", wrap(async (req, res) => {
  if (!needAdmin(req, res)) return;
  res.json({ orders: await listOrders(deps) });
}));
app.get("/api/admin/webhook-events", wrap(async (req, res) => {
  if (!needAdmin(req, res)) return;
  res.json({ events: await listWebhookEvents(deps) });
}));
app.post("/api/admin/orders/:orderNumber/refund", wrap(async (req, res) => {
  if (!needAdmin(req, res)) return;
  const order = await deps.orders.getByNumber(req.params.orderNumber);
  if (!order) return res.status(404).json({ error: "not_found", message: "We couldn't find that order." });
  res.json(await issueRefund(deps, { order, amountCents: req.body?.amountCents, reason: req.body?.reason }));
}));
app.use("/api", (_req, res) => res.status(404).json({ error: "not_found", message: "No such endpoint." }));

// --- The storefront ----------------------------------------------------------------------
const dist = path.join(root, "dist");
if (existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: "1h" }));
  app.get(/.*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

async function initWithRetry(attempts = 5) {
  for (let i = 1; i <= attempts; i++) {
    try {
      return await initSchema();
    } catch (e) {
      console.warn(`[demoshop] database setup attempt ${i}/${attempts} failed: ${e.message}`);
      if (i === attempts) throw e;
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

initWithRetry()
  .then(() => app.listen(cfg.port, () => console.log(
    `[demoshop] http://localhost:${cfg.port} public=${cfg.publicBaseUrl} payments=${paymentsConfigured} s3=${s3Configured} db=${Boolean(pool)}`)))
  .catch((e) => { console.error("[demoshop] could not start", e); process.exit(1); });
