import { hsConfigured } from "../config.mjs";
import { hsFetch, HS_STATUS_MAP } from "../integrations/hyperswitch.mjs";

/**
 * Command: reconcile an order against the source of truth.
 * Redirect parameters are never trusted — we retrieve the payment with the
 * secret key (force_sync) and apply its status. Webhook handlers also
 * call this.
 */
export async function reconcileOrder(deps, order) {
  if (!order) return null;
  if (order.payment_id && hsConfigured) {
    try {
      const p = await hsFetch("GET", `/payments/${order.payment_id}`, { query: { force_sync: true } });
      const mapped = HS_STATUS_MAP[p.status];
      if (mapped) {
        await deps.orders.update(order.id, mapped, { paymentId: p.payment_id });
        return deps.orders.getByNumber(order.order_number);
      }
    } catch (e) {
      console.warn("[reconcile] hyperswitch retrieve failed:", e.message);
    }
  }
  return order;
}

export async function reconcileByNumber(deps, orderNumber) {
  const order = await deps.orders.getByNumber(orderNumber);
  return reconcileOrder(deps, order);
}
