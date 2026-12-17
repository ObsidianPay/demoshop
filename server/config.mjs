import "dotenv/config";

export const cfg = {
  port: Number(process.env.PORT || 5511),
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 5511}`).replace(/\/$/, ""),
  publishableKey: process.env.OBSIDIANPAY_PUBLISHABLE_KEY || "",
  secretKey: process.env.OBSIDIANPAY_SECRET_KEY || "",
  hsApiBase: (process.env.OBSIDIANPAY_API_URL || "https://orion.obsidianpay.bz").replace(/\/$/, ""),
  hsSdkUrl: (process.env.OBSIDIANPAY_SDK_URL || process.env.OBSIDIANPAY_API_URL || "https://orion.obsidianpay.bz").replace(/\/$/, ""),
  // Merchant signing key (payment_response_hash_key): HMAC-SHA512 for
  // Hyperswitch outgoing webhooks and signed redirect responses.
  hsWebhookSecret: process.env.OBSIDIANPAY_SIGNING_KEY || process.env.OBSIDIANPAY_WEBHOOK_SECRET || "",
  databaseUrl: process.env.DATABASE_URL || "",
  adminToken: process.env.DEMO_ADMIN_TOKEN || "",
  currency: process.env.STORE_CURRENCY || "USD",
  bucket: process.env.AWS_S3_BUCKET || "assets",
};

export const hsConfigured = Boolean(cfg.secretKey && cfg.publishableKey);
export const returnUrlFor = (extra = "") => `${cfg.publicBaseUrl}/checkout/return${extra}`;
