import { cfg } from "../config.mjs";
import { hsFetch } from "../integrations/hyperswitch.mjs";

/** Commands (admin): inspect / capture a Hyperswitch payment (secret key). */
export async function retrievePayment(paymentId) {
  return hsFetch("GET", `/payments/${paymentId}`, {
    query: { force_sync: true, expand_attempts: true, expand_captures: true },
  });
}

export async function capturePayment(paymentId, body) {
  return hsFetch("POST", `/payments/${paymentId}/capture`, { body: body || {} });
}

/** Command: wallet session tokens (publishable key only) for SDK wallets. */
export async function createSessionTokens({ paymentId, clientSecret, wallets }) {
  return hsFetch("POST", "/payments/session_tokens", {
    apiKey: cfg.publishableKey,
    body: { payment_id: paymentId, client_secret: clientSecret, wallets },
  });
}
