import { randomUUID } from "node:crypto";

import { cfg } from "../config.mjs";

function httpError(status, code, message) {
  return Object.assign(new Error(message), { status, code });
}

/**
 * Command: create a pending order.
 * Prices and stock are always re-read from the catalogue — client-sent
 * prices are never trusted.
 */
export async function createOrder(deps, { customerName, customerEmail, shippingAddress, items }) {
  if (!customerName || !customerEmail || !Array.isArray(items) || items.length === 0) {
    throw httpError(400, "invalid_request", "Missing customer details or items.");
  }
  let amountCents = 0;
  const lines = [];
  for (const item of items) {
    const product = await deps.products.getById(Number(item.productId));
    if (!product) throw httpError(400, "invalid_request", `Unknown product ${item.productId}.`);
    const qty = Math.max(1, Math.min(99, Number(item.qty) || 1));
    if (product.stock < qty) {
      throw httpError(409, "out_of_stock", `"${product.name}" only has ${product.stock} left.`);
    }
    amountCents += product.price_cents * qty;
    lines.push({ productId: product.id, qty, unitPriceCents: product.price_cents });
  }

  const id = randomUUID();
  const orderNumber = `OP-${id.slice(0, 8).toUpperCase()}`;
  return deps.orders.insertWithItems({
    id,
    orderNumber,
    customerName,
    customerEmail,
    shippingAddress: shippingAddress || {},
    amountCents,
    currency: cfg.currency,
    lines,
  });
}
