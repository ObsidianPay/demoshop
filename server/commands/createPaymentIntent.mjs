import { cfg, paymentsConfigured, returnUrlFor } from "../config.mjs";
import { opFetch } from "../integrations/obsidianpay.mjs";
import { recordEvent } from "../services/events.mjs";

/**
 * Command: create the Obsidian Pay payment for an order (POST /payments, with the secret
 * API key). The browser gets only the payment's client_secret, which the web SDK needs to
 * show the payment form for this one payment.
 */
export async function createPaymentIntent(deps, { orderNumber }) {
  const order = await deps.orders.getByNumber(orderNumber);
  if (!order) throw Object.assign(new Error("Order not found."), { status: 404, code: "not_found" });
  if (["paid", "refunded", "partially_refunded"].includes(order.status)) {
    throw Object.assign(new Error("This order is already paid."), { status: 409, code: "already_paid" });
  }
  if (!paymentsConfigured) {
    throw Object.assign(new Error("Payments aren't set up on this shop's server."), { status: 503, code: "not_configured" });
  }

  const customerId = order.customer_id || `cus_${order.id.replaceAll("-", "").slice(0, 24)}`;
  const items = order.items || [];
  const cart = items.map((i) => `${i.qty}x ${i.name}`).join(", ");
  const addr = order.shipping_address || {};
  const [firstName, ...rest] = order.customer_name.split(/\s+/);
  // billing and shipping take { address: {...}, email }: a flat { line1 } is refused.
  const address = {
    address: Object.fromEntries(Object.entries({
      line1: addr.line1, line2: addr.line2, city: addr.city, state: addr.district, country: "BZ",
      first_name: firstName, last_name: rest.join(" ") || undefined,
    }).filter(([, v]) => v)),
    email: order.customer_email,
  };

  const body = {
    amount: order.amount_cents, // minor units: 1500 is BZ$15.00
    currency: order.currency,
    confirm: false, // the customer confirms in the payment form
    capture_method: "automatic",
    return_url: returnUrlFor(`?order=${order.order_number}`),
    customer: { id: customerId, name: order.customer_name, email: order.customer_email },
    billing: address,
    shipping: address,
    // The cart, one entry per line; it shows on the payment in the dashboard.
    order_details: items.map((i) => ({
      product_name: i.name,
      quantity: i.qty,
      amount: i.unitPriceCents,
      product_id: i.slug,
      category: i.category,
      requires_shipping: true,
    })),
    description: `Meridian Supply Co. order ${order.order_number}`,
    metadata: { order_number: order.order_number, cart: cart.slice(0, 480) },
  };
  const payment = await opFetch("POST", "/payments", { body });

  await deps.orders.attachPayment(order.id, { paymentId: payment.payment_id, customerId });
  await recordEvent(deps, order.id, "payment_created", "Payment created with the secret API key",
    {
      request: "POST /payments",
      payment_id: payment.payment_id,
      amount: body.amount,
      currency: body.currency,
      status: payment.status,
      note: "Only the client_secret is sent to the browser, for the payment form.",
    });
  return {
    paymentId: payment.payment_id,
    clientSecret: payment.client_secret,
    publishableKey: cfg.publishableKey,
  };
}
