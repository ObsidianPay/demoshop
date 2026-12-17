import { cfg } from "../config.mjs";
import { hmacHex, safeEqual } from "../services/signatures.mjs";

/**
 * Command/query: verify a Hyperswitch redirect-response signature.
 *
 * When the business profile has payment-response hashing enabled, the
 * router appends `signature` + `signature_algorithm=HMAC-SHA512` to the
 * return URL. The signed string is every other query param sorted by
 * (key, value), joined as `key=value&key=value…`, HMAC-SHA512 hex keyed
 * with the merchant signing key (payment_response_hash_key).
 *
 * This only proves the redirect itself was authentic — the order status is
 * still reconciled server-side via reconcileOrder().
 */
export function verifyReturnSignature(params = {}) {
  const signature = Array.isArray(params.signature) ? params.signature[0] : params.signature;
  if (!signature) return { present: false, valid: null };
  if (!cfg.hsWebhookSecret) return { present: true, valid: null, reason: "signing key not configured on server" };

  const entries = [];
  for (const [key, value] of Object.entries(params)) {
    if (key === "signature" || key === "signature_algorithm") continue;
    for (const v of Array.isArray(value) ? value : [value]) entries.push([key, String(v)]);
  }
  entries.sort((a, b) => (a[0] === b[0] ? (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0) : a[0] < b[0] ? -1 : 1));
  const signed = entries.map(([k, v]) => `${k}=${v}`).join("&");
  return { present: true, valid: safeEqual(hmacHex(cfg.hsWebhookSecret, signed, "sha512"), signature) };
}
