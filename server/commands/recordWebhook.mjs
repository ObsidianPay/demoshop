import { cfg } from "../config.mjs";
import { hmacHex, safeEqual } from "../services/signatures.mjs";
import { recordEvent } from "../services/events.mjs";
import { applyPayment, reconcileOrder } from "./reconcileOrder.mjs";

const PAYMENT_EVENTS = new Set(["payment_succeeded", "payment_failed", "payment_processing", "payment_cancelled"]);
const REFUND_EVENTS = new Set(["refund_succeeded", "refund_failed"]);

/**
 * Command: an Obsidian Pay webhook. `X-Webhook-Signature-512` is the hex HMAC-SHA512 of
 * the raw body, keyed with the signing key. A request whose signature doesn't match is
 * kept for inspection and otherwise ignored. With no signing key set, the body isn't
 * trusted: the payment is read from the API instead.
 */
export async function recordWebhook(deps, rawBody, signature) {
  const verified = cfg.signingKey ? safeEqual(hmacHex(cfg.signingKey, rawBody, "sha512"), signature || "") : null;
  let payload = {};
  try { payload = JSON.parse(rawBody); } catch { /* keep it as evidence below */ }

  await deps.events.insert({ source: "obsidianpay", eventType: payload.event_type || null, signatureOk: verified, payload });
  if (verified === false) {
    console.warn("[webhook] signature mismatch, ignored", payload.event_id || "");
    return { received: true };
  }

  const object = payload.content?.object || {};
  const order = object.payment_id ? await deps.orders.getByPaymentId(object.payment_id) : null;
  if (!order) return { received: true };

  const how = verified ? "signature checked" : "no signing key set: read from the API";
  await recordEvent(deps, order.id, "webhook", `Webhook received: ${payload.event_type} (${how})`,
    { event_id: payload.event_id, event_type: payload.event_type });

  if (PAYMENT_EVENTS.has(payload.event_type)) {
    if (verified) await applyPayment(deps, order, object, "webhook");
    else await reconcileOrder(deps, order);
  } else if (REFUND_EVENTS.has(payload.event_type) && verified && object.refund_id) {
    await deps.orders.upsertRefund({
      refundId: object.refund_id,
      orderId: order.id,
      amountCents: Number(object.refund_amount ?? object.amount ?? 0),
      status: object.status,
      reason: object.reason || null,
    });
  }
  return { received: true };
}
