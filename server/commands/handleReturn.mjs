import { cfg } from "../config.mjs";
import { hmacHex, safeEqual } from "../services/signatures.mjs";
import { recordEvent } from "../services/events.mjs";
import { reconcileOrder } from "./reconcileOrder.mjs";

/**
 * Checks the return URL's signature. The signed string is every other parameter, sorted
 * by name then value, joined as `name=value&...`; the signature is its hex HMAC-SHA512
 * keyed with the signing key. Returns true, false, or null when it can't be checked.
 */
export function verifyReturnSignature(params) {
  const signature = params.signature;
  if (!signature || !cfg.signingKey) return null;
  const signed = Object.entries(params)
    .filter(([k]) => k !== "signature" && k !== "signature_algorithm")
    .flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).map((x) => [k, String(x)]))
    .sort(([a, x], [b, y]) => (a === b ? (x < y ? -1 : x > y ? 1 : 0) : a < b ? -1 : 1))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  return safeEqual(hmacHex(cfg.signingKey, signed, "sha512"), String(signature));
}

/**
 * Command: the customer came back from Obsidian Pay. The parameters only say which order
 * this is; its state is read from the API before anything is shown.
 */
export async function handleReturn(deps, params) {
  const order = await deps.orders.getByNumber(String(params.order || ""));
  if (!order) return { order: null, signature: null };
  const signature = verifyReturnSignature(params);
  await recordEvent(deps, order.id, "return",
    `Customer returned to the shop (status=${params.status || "?"}; signature ${signature === true ? "valid" : signature === false ? "INVALID" : "not checked"})`,
    { status_param: params.status, payment_id_param: params.payment_id,
      note: "The return URL can be edited by anyone, so the shop reads the payment itself." });
  return { order: await reconcileOrder(deps, order, { record: true }), signature };
}
