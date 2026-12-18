import { FAILURE_MESSAGES } from "../integrations/obsidianpay.mjs";

/**
 * What a shopper sees of an order. The order number is the only key, so the email is
 * masked and the street address left out.
 */
export function publicOrder(order) {
  if (!order) return null;
  const [user, domain] = String(order.customer_email).split("@");
  const addr = order.shipping_address || {};
  return {
    order_number: order.order_number,
    status: order.status,
    customer_name: order.customer_name,
    customer_email: `${user.slice(0, 2)}${"•".repeat(Math.max(1, user.length - 2))}@${domain}`,
    ship_to: [addr.city, addr.district].filter(Boolean).join(", "),
    amount_cents: order.amount_cents,
    refunded_cents: order.refunded_cents,
    currency: order.currency,
    payment_id: order.payment_id,
    reference_id: order.reference_id,
    error_code: order.error_code,
    failure_message: order.error_code ? FAILURE_MESSAGES[order.error_code] || "The payment didn't go through." : null,
    items: order.items,
    created_at: order.created_at,
    paid_at: order.paid_at,
  };
}

export async function getOrderEvents(deps, orderNumber) {
  const order = await deps.orders.getByNumber(orderNumber);
  return order ? deps.events.listOrderEvents(order.id) : null;
}

export async function listOrders(deps) {
  return deps.orders.list(100);
}

export async function listWebhookEvents(deps) {
  return deps.events.list(50);
}
