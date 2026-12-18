import { paymentsConfigured } from "../config.mjs";
import { opFetch, ORDER_STATUS } from "../integrations/obsidianpay.mjs";
import { recordEvent } from "../services/events.mjs";

/**
 * Applies a payment's state to its order, as read from Obsidian Pay. Moving to paid also
 * takes the items out of stock, once.
 */
export async function applyPayment(deps, order, payment, via) {
  const status = ORDER_STATUS[payment.status];
  if (!status) return false;
  const before = await deps.orders.applyPaymentState(order.id, {
    status,
    errorCode: status === "failed" ? payment.error_code || "failed" : null,
    referenceId: payment.reference_id || null,
  });
  if (before === null) return false;
  if (status === "paid") await deps.orders.commitStock(order.id);
  await recordEvent(deps, order.id, "status", `Order ${before} → ${status} (${via})`,
    { payment_status: payment.status, error_code: payment.error_code || undefined, reference_id: payment.reference_id || undefined });
  return true;
}

/**
 * Command: bring an order up to date by reading its payment with the secret key. The
 * return URL's parameters are never trusted for this; they only say which order to check.
 */
export async function reconcileOrder(deps, order, { record = false } = {}) {
  if (!order?.payment_id || !paymentsConfigured) return order;
  try {
    const payment = await opFetch("GET", `/payments/${order.payment_id}`, { query: { force_sync: true } });
    if (record) {
      await recordEvent(deps, order.id, "payment_read", `Payment read from Obsidian Pay: ${payment.status}`,
        { request: `GET /payments/${order.payment_id}`, status: payment.status });
    }
    if (await applyPayment(deps, order, payment, "read from the API")) {
      return deps.orders.getByNumber(order.order_number);
    }
  } catch (e) {
    console.warn("[reconcile] could not read the payment:", e.message);
  }
  return order;
}

export async function reconcileByNumber(deps, orderNumber, options) {
  return reconcileOrder(deps, await deps.orders.getByNumber(orderNumber), options);
}
