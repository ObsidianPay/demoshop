import { cfg } from "../config.mjs";

/**
 * Hyperswitch (ObsidianPay router) client.
 * Both key kinds travel in the same `api-key` header; the router dispatches
 * by prefix (`pk_…` = publishable/client flow, otherwise secret/merchant flow).
 */
export async function hsFetch(method, pathName, { apiKey = cfg.secretKey, body, query } = {}) {
  const url = new URL(cfg.hsApiBase + pathName);
  for (const [k, v] of Object.entries(query || {})) if (v !== undefined) url.searchParams.set(k, String(v));
  const res = await fetch(url, {
    method,
    headers: { "api-key": apiKey, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  if (!res.ok) {
    const err = new Error(json.message || json.error || json.code || `Hyperswitch ${res.status}`);
    err.status = res.status;
    err.payload = json;
    throw err;
  }
  return json;
}

export const HS_STATUS_MAP = {
  succeeded: "paid",
  processing: "processing",
  requires_customer_action: "processing",
  requires_merchant_action: "processing",
  requires_capture: "processing",
  partially_captured: "paid",
  partially_captured_and_capturable: "processing",
  failed: "failed",
  cancelled: "failed",
  requires_payment_method: "pending_payment",
  requires_confirmation: "pending_payment",
};
