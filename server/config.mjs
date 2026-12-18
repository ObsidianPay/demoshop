import "dotenv/config";

const trim = (url) => url.replace(/\/$/, "");

export const cfg = {
  port: Number(process.env.PORT || 5511),
  publicBaseUrl: trim(process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 5511}`),
  // Obsidian Pay's Payments API. The secret key never leaves this server.
  apiUrl: trim(process.env.OBSIDIANPAY_API_URL || "https://orion.obsidianpay.bz"),
  // Where the browser loads HyperLoader.js from.
  sdkUrl: trim(process.env.OBSIDIANPAY_SDK_URL || "https://websdk.obsidianpay.bz"),
  publishableKey: process.env.OBSIDIANPAY_PUBLISHABLE_KEY || "",
  secretKey: process.env.OBSIDIANPAY_SECRET_KEY || "",
  // Signs webhooks and the return URL (HMAC-SHA512). Dashboard: Settings -> Payment settings.
  signingKey: process.env.OBSIDIANPAY_SIGNING_KEY || process.env.OBSIDIANPAY_WEBHOOK_SECRET || "",
  databaseUrl: process.env.DATABASE_URL || "",
  adminToken: process.env.DEMO_ADMIN_TOKEN || "",
  currency: process.env.STORE_CURRENCY || "BZD",
  bucket: process.env.AWS_S3_BUCKET || "assets",
  // "sandbox" when the keys are Obsidian Pay sandbox keys: the store then says no money moves.
  testMode: process.env.STORE_MODE === "sandbox",
  sourceUrl: process.env.SOURCE_URL || "https://github.com/ObsidianPay/demoshop",
  docsUrl: process.env.DOCS_URL || "https://obsidianpay.github.io/core-docs/merchants/online-payments/",
};

export const paymentsConfigured = Boolean(cfg.secretKey && cfg.publishableKey);
export const returnUrlFor = (extra = "") => `${cfg.publicBaseUrl}/checkout/return${extra}`;
