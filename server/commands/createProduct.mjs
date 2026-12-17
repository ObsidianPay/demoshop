import { randomUUID } from "node:crypto";

import { cfg } from "../config.mjs";
import { imageUrlFor, presignPut, s3, s3Configured } from "../integrations/s3.mjs";

/** Command (admin): create a product, optionally with an S3-uploaded image. */
export async function createProduct(deps, input) {
  const { name, description, priceCents, currency, category, badge, stock, imageUrl, imageKey, slug } = input;
  if (!name || !priceCents) {
    throw Object.assign(new Error("name and priceCents are required."), { status: 400, code: "invalid_request" });
  }
  const finalSlug =
    slug || `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${randomUUID().slice(0, 4)}`;
  const product = await deps.products.insert({
    slug: finalSlug,
    name,
    description: description || "",
    priceCents: Number(priceCents),
    currency: currency || cfg.currency,
    category: category || "General",
    badge: badge || null,
    stock: Number(stock ?? 25),
    imageUrl: imageUrl || null,
    imageKey: imageKey || null,
  });
  return { ...product, imageUrl: await imageUrlFor(product) };
}

/** Command (admin): presigned PUT URL for direct browser→S3 product-image upload. */
export async function presignProductImage({ filename, contentType }) {
  if (!s3Configured || !s3) {
    throw Object.assign(new Error("AWS_* S3 env vars are not set on the server."), { status: 503, code: "s3_not_configured" });
  }
  const ext = (filename || "image.jpg").split(".").pop().replace(/[^a-z0-9]/gi, "").toLowerCase() || "jpg";
  const key = `products/${randomUUID()}.${ext}`;
  const putUrl = await presignPut(key, contentType || "image/jpeg");
  return { putUrl, key, expiresIn: 600 };
}
