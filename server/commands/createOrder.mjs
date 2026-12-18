import { randomUUID } from "node:crypto";

import { cfg } from "../config.mjs";
import { recordEvent } from "../services/events.mjs";

function httpError(status, code, message) {
  return Object.assign(new Error(message), { status, code });
}

const DISTRICTS = new Set(["Belize", "Cayo", "Corozal", "Orange Walk", "Stann Creek", "Toledo"]);

/**
 * Command: create a pending order. Prices and stock come from the catalogue: whatever the
 * browser says they are is ignored, so the amount charged is always the shop's own.
 */
export async function createOrder(deps, { customerName, customerEmail, shippingAddress, items }) {
  const name = String(customerName || "").trim();
  const email = String(customerEmail || "").trim();
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw httpError(400, "invalid_request", "Enter your name and a valid email address.");
  }
  if (!Array.isArray(items) || items.length === 0) throw httpError(400, "invalid_request", "Your cart is empty.");
  const addr = shippingAddress || {};
  if (!addr.line1 || !addr.city || !DISTRICTS.has(addr.district)) {
    throw httpError(400, "invalid_request", "Enter a delivery address in Belize.");
  }

  let amountCents = 0;
  const lines = [];
  for (const item of items) {
    const product = await deps.products.getById(Number(item.productId));
    if (!product) throw httpError(400, "invalid_request", "Something in your cart is no longer sold.");
    const qty = Math.max(1, Math.min(10, Number(item.qty) || 1));
    if (product.stock < qty) {
      throw httpError(409, "out_of_stock", `Only ${product.stock} of "${product.name}" left.`);
    }
    amountCents += product.price_cents * qty;
    lines.push({ productId: product.id, qty, unitPriceCents: product.price_cents });
  }

  const id = randomUUID();
  const order = await deps.orders.insertWithItems({
    id,
    orderNumber: `MS-${id.slice(0, 8).toUpperCase()}`,
    customerName: name,
    customerEmail: email,
    shippingAddress: {
      line1: String(addr.line1).trim(),
      line2: String(addr.line2 || "").trim(),
      city: String(addr.city).trim(),
      district: addr.district,
      phone: String(addr.phone || "").trim(),
      country: "BZ",
    },
    amountCents,
    currency: cfg.currency,
    lines,
  });
  await recordEvent(deps, id, "order", "Order created on the shop's server",
    { amount: amountCents, currency: cfg.currency, note: "Prices are taken from the catalogue, never from the browser." });
  return order;
}
