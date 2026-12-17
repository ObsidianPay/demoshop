/** Queries (read-only): orders and webhook-event log. */
export async function getOrder(deps, orderNumber) {
  return deps.orders.getByNumber(orderNumber);
}

export async function listOrders(deps) {
  return deps.orders.list(100);
}

export async function listWebhookEvents(deps) {
  return deps.events.list(50);
}
