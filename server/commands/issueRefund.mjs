import { hsFetch } from "../integrations/hyperswitch.mjs";

/**
 * Command (admin): refund a paid SDK order via Hyperswitch `POST /refunds`
 * (secret key). Amount omitted = full refund.
 */
export async function issueRefund(deps, { order, amountCents, reason }) {
  if (!order.payment_id) {
    throw Object.assign(new Error("Order has no Hyperswitch payment_id to refund."),
      { status: 400, code: "no_payment" });
  }
  const amount = amountCents ? Number(amountCents) : null;
  const refund = await hsFetch("POST", "/refunds", {
    body: {
      payment_id: order.payment_id,
      ...(amount ? { amount } : {}),
      reason: reason || "requested_by_customer",
      metadata: { order_number: order.order_number },
    },
  });
  if (refund.status === "succeeded") {
    await deps.orders.update(order.id, amount && amount < order.amount_cents ? "partially_refunded" : "refunded");
  }
  return refund;
}
