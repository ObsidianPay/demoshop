/**
 * The order's integration log: each step the shop took with Obsidian Pay, shown on the
 * order page so shoppers and developers can see how the payment worked. Never holds
 * secrets: keys, signatures and client secrets are left out.
 */
export function recordEvent(deps, orderId, kind, summary, detail = {}) {
  return deps.events.insertOrderEvent({ orderId, kind, summary, detail }).catch((e) => {
    console.warn("[events] could not record", kind, e.message);
  });
}
