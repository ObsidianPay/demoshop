import { imageUrlFor } from "../integrations/s3.mjs";

/** Queries (read-only): product catalogue with presentation image URLs. */
export async function listProducts(deps, { category, query } = {}) {
  const [products, categories] = await Promise.all([
    deps.products.list({ category, query }),
    deps.products.categories(),
  ]);
  return {
    products: await Promise.all(products.map(async (p) => ({ ...p, imageUrl: await imageUrlFor(p) }))),
    categories,
  };
}

export async function getProduct(deps, slug) {
  const product = await deps.products.getBySlug(slug);
  if (!product) return null;
  return { ...product, imageUrl: await imageUrlFor(product) };
}
