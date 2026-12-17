import { cfg } from "../config.mjs";
import { HS_STATUS_MAP } from "../integrations/hyperswitch.mjs";
import { hmacHex, safeEqual } from "../services/signatures.mjs";
import { reconcileOrder } from "./reconcileOrder.mjs";

const PAYMENT_EVENTS = new Set([
  "payment_succeeded", "payment_failed", "payment_cancelled",
  "payment_processing", "payment_captured", "action_required",
]);

/**
 * Command: record a Hyperswitch outgoing webhook and apply it.
 * Signature header: `x-webhook-signature-512` (HMAC-SHA512 hex of the raw
 * body, keyed with the merchant webhook secret). Verified when
 * OBSIDIANPAY_WEBHOOK_SECRET is configured; the event is always stored.
 */
export async function recordHyperswitchWebhook(deps, rawBody, signature) {
  const ok = cfg.hsWebhookSecret ? safeEqual(hmacHex(cfg.hsWebhookSecret, rawBody, "sha512"), signature || "") : null;
  let payload = {};
  try { payload = JSON.parse(rawBody); } catch { /* keep raw evidence */ }

  await deps.events.insert({
    source: "hyperswitch",
    eventType: payload.event_type || null,
    signatureOk: ok,
    payload,
  });

  const paymentId = payload.content?.object?.payment_id;
  if (paymentId && PAYMENT_EVENTS.has(payload.event_type)) {
    const order = await deps.orders.getByPaymentId(paymentId);
    if (order) {
      const mapped = HS_STATUS_MAP[payload.content?.object?.status];
      if (mapped) await deps.orders.update(order.id, mapped);
      else await reconcileOrder(deps, order);
    }
  }
  return { received: true };
}
