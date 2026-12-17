/**
 * Demo shop server — composition root + thin HTTP adapters.
 *
 * CQRS layout:
 *   repositories/  all SQL (products, orders, webhook events)
 *   commands/      write use-cases (create order, payment intent,
 *                  refunds, webhooks, reconcile…)
 *   queries/       read use-cases (catalogue, orders, public config…)
 *   integrations/  Hyperswitch router, ObsidianCore, S3 clients
 *   db/            pool + schema/migrations
 * This file only wires HTTP → command/query handlers.
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import cors from "cors";
import express from "express";

import { confirmPaymentProxy } from "./commands/confirmPaymentProxy.mjs";
import { createOrder } from "./commands/createOrder.mjs";
import { createPaymentIntent } from "./commands/createPaymentIntent.mjs";
import { createProduct, presignProductImage } from "./commands/createProduct.mjs";
import { issueRefund } from "./commands/issueRefund.mjs";
import { capturePayment, createSessionTokens, retrievePayment } from "./commands/paymentAdmin.mjs";
import { recordHyperswitchWebhook } from "./commands/recordHyperswitchWebhook.mjs";
import { reconcileByNumber } from "./commands/reconcileOrder.mjs";
import { verifyReturnSignature } from "./commands/verifyReturnSignature.mjs";
import { cfg, hsConfigured } from "./config.mjs";
import { pool } from "./db/pool.mjs";
import { initSchema } from "./db/schema.mjs";
import { s3Configured } from "./integrations/s3.mjs";
import { getOrder, listOrders, listWebhookEvents } from "./queries/orders.mjs";
import { getProduct, listProducts } from "./queries/catalog.mjs";
import { health, publicConfig } from "./queries/system.mjs";
import { OrdersRepository } from "./repositories/orders.mjs";
import { ProductsRepository } from "./repositories/products.mjs";
import { WebhookEventsRepository } from "./repositories/webhookEvents.mjs";
import { safeEqual } from "./services/signatures.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const deps = pool
  ? {
      products: new ProductsRepository(pool),
      orders: new OrdersRepository(pool),
      events: new WebhookEventsRepository(pool),
    }
  : null;

const app = express();
app.disable("x-powered-by");
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "64kb" }));

function fail(res, err, fallback = 502) {
  const status = err.status && err.status >= 400 && err.status < 600 ? err.status : fallback;
  console.error("[error]", err.message, err.payload || "");
  res.status(status).json({ error: err.code || "request_failed", message: err.message, detail: err.payload || undefined });
}
function dbRequired(res) {
  if (!deps) { res.status(503).json({ error: "database_not_configured", message: "DATABASE_URL is not set." }); return false; }
  return true;
}
function requireAdmin(req, res) {
  if (!cfg.adminToken) {
    res.status(503).json({ error: "admin_disabled", message: "DEMO_ADMIN_TOKEN is not set on the server." });
    return false;
  }
  if (!safeEqual(req.header("x-admin-token") || "", cfg.adminToken)) {
    res.status(401).json({ error: "unauthorized", message: "Invalid admin token." });
    return false;
  }
  return true;
}
async function adminOrder(req, res) {
  if (!requireAdmin(req, res) || !dbRequired(res)) return null;
  const order = await deps.orders.getByNumber(req.params.orderNumber);
  if (!order) { res.status(404).json({ error: "not_found", message: "Order not found." }); return null; }
  return order;
}
const wrap = (fn) => async (req, res) => { try { await fn(req, res); } catch (e) { fail(res, e); } };

// --- Queries ---------------------------------------------------------------
app.get("/api/health", wrap(async (_req, res) => res.json(await health())));
app.get("/api/config", (_req, res) => res.json(publicConfig()));
app.get("/api/products", wrap(async (req, res) => {
  if (!dbRequired(res)) return;
  res.json(await listProducts(deps, { category: req.query.category, query: req.query.q }));
}));
app.get("/api/products/:slug", wrap(async (req, res) => {
  if (!dbRequired(res)) return;
  const product = await getProduct(deps, req.params.slug);
  if (!product) return res.status(404).json({ error: "not_found", message: "Product not found." });
  res.json(product);
}));
app.get("/api/orders/:orderNumber", wrap(async (req, res) => {
  if (!dbRequired(res)) return;
  const order = req.query.refresh ? await reconcileByNumber(deps, req.params.orderNumber) : await getOrder(deps, req.params.orderNumber);
  if (!order) return res.status(404).json({ error: "not_found", message: "Order not found." });
  res.json(order);
}));

// --- Commands: orders & checkout -------------------------------------------
app.post("/api/orders", wrap(async (req, res) => {
  if (!dbRequired(res)) return;
  res.status(201).json(await createOrder(deps, req.body || {}));
}));
app.post("/api/payments/intent", wrap(async (req, res) => {
  if (!dbRequired(res)) return;
  res.json(await createPaymentIntent(deps, { orderNumber: req.body?.orderNumber }));
}));
app.post("/api/payments/confirm-proxy", wrap(async (req, res) => {
  if (!dbRequired(res)) return;
  res.json(await confirmPaymentProxy(deps, { ...(req.body || {}), userAgent: req.header("user-agent") }));
}));
app.post("/api/payments/session-tokens", wrap(async (req, res) => {
  res.json(await createSessionTokens(req.body || {}));
}));

app.post("/api/checkout/verify-return", (req, res) => {
  res.json(verifyReturnSignature(req.body?.params || {}));
});

// --- Return URL (GET redirect from Hyperswitch; POST form_post tolerated) --
app.post("/checkout/return", (req, res) => {
  const params = new URLSearchParams({ ...(req.query || {}), ...(req.body || {}) });
  res.redirect(303, `/checkout/return?${params.toString()}`);
});

// --- Webhooks ---------------------------------------------------------------
app.post("/api/webhooks/hyperswitch", express.raw({ type: "application/json", limit: "1mb" }), wrap(async (req, res) => {
  if (!dbRequired(res)) return res.json({ received: true });
  const raw = Buffer.isBuffer(req.body) ? req.body.toString("utf8") : "";
  res.json(await recordHyperswitchWebhook(deps, raw, req.header("x-webhook-signature-512") || ""));
}));
// --- Admin (demo, token-gated) ----------------------------------------------
app.post("/api/uploads/presign", wrap(async (req, res) => {
  if (!requireAdmin(req, res)) return;
  res.json(await presignProductImage(req.body || {}));
}));
app.post("/api/admin/products", wrap(async (req, res) => {
  if (!requireAdmin(req, res) || !dbRequired(res)) return;
  res.status(201).json(await createProduct(deps, req.body || {}));
}));
app.get("/api/admin/orders", wrap(async (req, res) => {
  if (!requireAdmin(req, res) || !dbRequired(res)) return;
  res.json({ orders: await listOrders(deps) });
}));
app.get("/api/admin/webhook-events", wrap(async (req, res) => {
  if (!requireAdmin(req, res) || !dbRequired(res)) return;
  res.json({ events: await listWebhookEvents(deps) });
}));
app.post("/api/admin/orders/:orderNumber/refund", wrap(async (req, res) => {
  const order = await adminOrder(req, res);
  if (!order) return;
  res.json(await issueRefund(deps, { order, amountCents: req.body?.amountCents, reason: req.body?.reason }));
}));
app.get("/api/admin/payments/:paymentId", wrap(async (req, res) => {
  if (!requireAdmin(req, res)) return;
  res.json(await retrievePayment(req.params.paymentId));
}));
app.post("/api/admin/payments/:paymentId/capture", wrap(async (req, res) => {
  if (!requireAdmin(req, res)) return;
  res.json(await capturePayment(req.params.paymentId, req.body || {}));
}));

// --- Static frontend ---------------------------------------------------------
const dist = path.join(root, "dist");
if (existsSync(dist)) {
  app.use(express.static(dist));
  // The payment return page is a real SPA route (also the POST form_post
  // bounce target) — serve it explicitly before the catch-all.
  app.get("/checkout/return", (_req, res) => res.sendFile(path.join(dist, "index.html")));
  app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

async function initWithRetry(attempts = 5) {
  for (let i = 1; i <= attempts; i++) {
    try {
      return await initSchema();
    } catch (e) {
      console.warn(`[demoshop] schema init attempt ${i}/${attempts} failed: ${e.message}`);
      if (i === attempts) throw e;
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

initWithRetry()
  .then(() => app.listen(cfg.port, () => console.log(
    `[demoshop] http://localhost:${cfg.port} public=${cfg.publicBaseUrl} hs=${hsConfigured} s3=${s3Configured} db=${Boolean(pool)}`)))
  .catch((e) => { console.error("[demoshop] init failed", e); process.exit(1); });
