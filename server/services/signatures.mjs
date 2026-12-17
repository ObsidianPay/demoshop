import { createHmac, timingSafeEqual } from "node:crypto";

export function hmacHex(secret, body, algo = "sha256") {
  return createHmac(algo, secret).update(body).digest("hex");
}

export function safeEqual(a, b) {
  if (!a || !b) return false;
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}
