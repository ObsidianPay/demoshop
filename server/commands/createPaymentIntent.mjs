import { cfg, hsConfigured, returnUrlFor } from "../config.mjs";
import { hsFetch } from "../integrations/hyperswitch.mjs";

/**
 * Command: create a Hyperswitch payment INTENT for the embedded SDK flow.
 * The secret key stays server-side; the browser only receives the
 * paymentId + clientSecret (+ publishable key) and confirms via the SDK.
 *
 * The whole cart is passed to Hyperswitch when possible: structured
 * `order_details` line items (product name, qty, unit amount in minor
 * units, shipping, image, category, type), billing/shipping address, and a
 * compact cart summary in metadata (metadata values are capped at 500
 * chars by the router).
 */
export async function createPaymentIntent(deps, { orderNumber }) {
  const order = await deps.orders.getByNumber(orderNumber);
  if (!order) throw Object.assign(new Error("Order not found."), { status: 404, code: "not_found" });
  if (!hsConfigured) {
    throw Object.assign(new Error("OBSIDIANPAY_SECRET_KEY / OBSIDIANPAY_PUBLISHABLE_KEY are not set on the server."),
      { status: 503, code: "sdk_not_configured" });
  }

  const customerId = order.customer_id || `cus_${order.id.replaceAll("-", "").slice(0, 32)}`;
  const orderDetails = (order.items || []).map((i) => ({
    product_name: i.name,
    quantity: i.qty,
    amount: i.unitPriceCents,
    requires_shipping: true,
    product_id: i.slug,
    category: i.category,
    product_type: "physical",
    ...(i.imageUrl ? { product_img_link: i.imageUrl } : {}),
  }));
  const cartSummary = (order.items || []).map((i) => `${i.qty}× ${i.name}`).join(", ").slice(0, 480);

  const addr = order.shipping_address || {};
  // Hyperswitch Address = { address: { line1, …, country, first_name, last_name }, email }
  // (flat line1… at the top level is rejected: deny_unknown_fields).
  const nameParts = (order.customer_name || "").trim().split(/\s+/);
  const hsAddressDetails = Object.fromEntries(
    [
      ["line1", addr.line1],
      ["line2", addr.line2],
      ["city", addr.city],
      ["state", addr.state],
      ["zip", addr.zip],
      ["first_name", nameParts[0]],
      ...(nameParts.length > 1 ? [["last_name", nameParts.slice(1).join(" ")]] : []),
    ].filter(([, v]) => v),
  );
  if (addr.country) hsAddressDetails.country = String(addr.country).toUpperCase().slice(0, 2);
  const hsAddress = { address: hsAddressDetails, email: order.customer_email };

  const payment = await hsFetch("POST", "/payments", {
    body: {
      amount: order.amount_cents,
      currency: order.currency,
      confirm: false,
      capture_method: "automatic",
      authentication_type: "three_ds",
      return_url: returnUrlFor(`?order_id=${order.order_number}`),
      customer: { id: customerId, name: order.customer_name, email: order.customer_email },
      ...(Object.keys(hsAddress).length ? { billing: hsAddress, shipping: hsAddress } : {}),
      order_details: orderDetails,
      metadata: {
        order_id: order.id,
        order_number: order.order_number,
        shop: "demoshop.obsidianpay.bz",
        item_count: String((order.items || []).reduce((s, i) => s + i.qty, 0)),
        cart: cartSummary,
      },
      description: `Order ${order.order_number}: ${cartSummary}`.slice(0, 500),
    },
  });

  await deps.orders.update(order.id, "pending_payment", {
    paymentId: payment.payment_id,
    paymentKind: "sdk",
    customerId,
  });
  return {
    paymentId: payment.payment_id,
    clientSecret: payment.client_secret,
    publishableKey: cfg.publishableKey,
    status: payment.status,
  };
}
