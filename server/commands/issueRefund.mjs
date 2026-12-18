import { opFetch } from "../integrations/obsidianpay.mjs";
import { recordEvent } from "../services/events.mjs";

/**
 * Command (admin): refund all or part of an order's payment (POST /refunds). The money
 * comes from the merchant's Obsidian Pay balance; Obsidian Pay's fee isn't returned.
 */
export async function issueRefund(deps, { order, amountCents, reason }) {
  if (!order.payment_id || !["paid", "partially_refunded"].includes(order.status)) {
    throw Object.assign(new Error("Only a paid order can be refunded."), { status: 400, code: "not_refundable" });
  }
  const remaining = order.amount_cents - order.refunded_cents;
  const amount = amountCents ? Math.round(Number(amountCents)) : remaining;
  if (!(amount > 0 && amount <= remaining)) {
    throw Object.assign(new Error(`Refund between 0.01 and ${(remaining / 100).toFixed(2)}.`),
      { status: 400, code: "invalid_amount" });
  }
  const refund = await opFetch("POST", "/refunds", {
    body: { payment_id: order.payment_id, amount, reason: reason || "Refund requested by the customer",
      metadata: { order_number: order.order_number } },
  });
  await deps.orders.upsertRefund({
    refundId: refund.refund_id, orderId: order.id, amountCents: amount, status: refund.status, reason: reason || null,
  });
  await recordEvent(deps, order.id, "refund", `Refund ${refund.status}: ${(amount / 100).toFixed(2)} ${order.currency}`,
    { request: "POST /refunds", refund_id: refund.refund_id, amount, status: refund.status,
      error_code: refund.error_code || undefined });
  return refund;
}
