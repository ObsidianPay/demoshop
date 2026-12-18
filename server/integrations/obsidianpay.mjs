import { cfg } from "../config.mjs";

/**
 * Obsidian Pay Payments API client (https://orion.obsidianpay.bz).
 * Your API key (secret) goes in the `api-key` header, from the server only.
 */
export async function opFetch(method, pathName, { body, query } = {}) {
  const url = new URL(cfg.apiUrl + pathName);
  for (const [k, v] of Object.entries(query || {})) if (v !== undefined) url.searchParams.set(k, String(v));
  const res = await fetch(url, {
    method,
    headers: { "api-key": cfg.secretKey, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  if (!res.ok) {
    const message = json.error?.message || json.message || `Obsidian Pay answered ${res.status}`;
    throw Object.assign(new Error(message), { status: res.status, payload: json });
  }
  return json;
}

/** A payment's status, as this shop's order status. */
export const ORDER_STATUS = {
  requires_payment_method: "pending_payment",
  requires_confirmation: "pending_payment",
  requires_customer_action: "awaiting_confirmation",
  processing: "processing",
  succeeded: "paid",
  failed: "failed",
  cancelled: "failed",
};

/**
 * What to tell the customer for each failure (merchant guide: "How a payment ends").
 * Deliberately vague about which card detail was wrong.
 */
export const FAILURE_MESSAGES = {
  card_not_verified: "The payment couldn't be completed. Check your card details and try again.",
  declined: "Your card was declined.",
  expired: "The payment timed out. Please try again.",
  obsidian_unavailable: "Obsidian Pay was briefly unavailable. Please try again in a few minutes.",
  obsidian_gateway_configuration: "We can't take payments right now. Please try again later.",
};
