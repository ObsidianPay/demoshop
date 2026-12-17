import { cfg } from "../config.mjs";
import { hsFetch, HS_STATUS_MAP } from "../integrations/hyperswitch.mjs";

/**
 * Command (FALLBACK ONLY): confirm with the publishable key via our server.
 * Used only when the SDK (HyperLoader.js) cannot load. In production the
 * browser confirms through SDK iframes so raw PAN never reaches the shop.
 */
export async function confirmPaymentProxy(deps, { paymentId, clientSecret, card, userAgent }) {
  if (!paymentId || !clientSecret || !card) {
    throw Object.assign(new Error("Missing paymentId, clientSecret or card."), { status: 400, code: "invalid_request" });
  }
  const payment = await hsFetch("POST", `/payments/${paymentId}/confirm`, {
    apiKey: cfg.publishableKey,
    body: {
      client_secret: clientSecret,
      payment_method: "card",
      payment_method_type: card.type || "credit",
      payment_method_data: {
        card: {
          card_number: card.number,
          card_exp_month: card.expMonth,
          card_exp_year: card.expYear,
          card_cvc: card.cvc,
          card_holder_name: card.holderName,
        },
      },
      browser_info: { user_agent: userAgent || "" },
    },
  });

  const orderNumber = payment.metadata?.order_number;
  if (orderNumber) {
    const order = await deps.orders.getByNumber(orderNumber);
    const mapped = HS_STATUS_MAP[payment.status];
    if (order && mapped) await deps.orders.update(order.id, mapped, { paymentId: payment.payment_id });
  }
  return payment;
}
