import { cfg, paymentsConfigured, returnUrlFor } from "../config.mjs";
import { pingPool } from "../db/pool.mjs";
import { s3Configured } from "../integrations/s3.mjs";

/** Queries (read-only): health, and the config the browser may see. Only the publishable
 *  key is ever sent to the browser. */
export async function health() {
  return { ok: true, db: await pingPool(), s3: s3Configured, payments: paymentsConfigured };
}

export function publicConfig() {
  return {
    publishableKey: cfg.publishableKey,
    sdkUrl: cfg.sdkUrl,
    apiUrl: cfg.apiUrl,
    paymentsConfigured,
    currency: cfg.currency,
    returnUrl: returnUrlFor(),
    testMode: cfg.testMode,
    sourceUrl: cfg.sourceUrl,
    docsUrl: cfg.docsUrl,
  };
}
