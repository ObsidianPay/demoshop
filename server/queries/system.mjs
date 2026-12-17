import { cfg, hsConfigured, returnUrlFor } from "../config.mjs";
import { pingPool } from "../db/pool.mjs";
import { s3Configured } from "../integrations/s3.mjs";

/** Queries (read-only): health check and browser-safe public config.
 *  Only the publishable key is ever exposed — never the secret/gateway keys. */
export async function health() {
  const db = await pingPool();
  return { ok: true, db, s3: s3Configured, hyperswitch: hsConfigured, publicBaseUrl: cfg.publicBaseUrl };
}

export function publicConfig() {
  return {
    publishableKey: cfg.publishableKey,
    sdkUrl: cfg.hsSdkUrl,
    hsApiBase: cfg.hsApiBase,
    sdkConfigured: hsConfigured,
    currency: cfg.currency,
    returnUrl: returnUrlFor(),
    storeName: "Meridian Supply Co.",
  };
}
