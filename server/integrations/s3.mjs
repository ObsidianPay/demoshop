import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { cfg } from "../config.mjs";

export const s3Configured = Boolean(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);

export const s3 = s3Configured
  ? new S3Client({
      forcePathStyle: true,
      endpoint: process.env.AWS_ENDPOINT_URL_S3 || undefined,
      region: process.env.AWS_REGION || "us-east-1",
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    })
  : null;

export function presignPut(key, contentType, expiresIn = 600) {
  return getSignedUrl(s3, new PutObjectCommand({ Bucket: cfg.bucket, Key: key, ContentType: contentType }), { expiresIn });
}

export async function presignGet(key, expiresIn = 7 * 24 * 3600) {
  try {
    return await getSignedUrl(s3, new GetObjectCommand({ Bucket: cfg.bucket, Key: key }), { expiresIn });
  } catch {
    return null;
  }
}

/** Resolve a product's displayable image URL (signed S3 URL if uploaded, else external URL). */
export async function imageUrlFor(product) {
  if (product.image_key && s3) return (await presignGet(product.image_key)) || product.image_url || null;
  return product.image_url || null;
}
