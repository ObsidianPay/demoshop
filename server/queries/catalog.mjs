import { imageUrlFor } from "../integrations/s3.mjs";

const present = async (p) => ({ ...p, imageUrl: await imageUrlFor(p) });

/** Queries (read-only): the catalogue, with image URLs ready to show. */
export async function listProducts(deps, { category, query, sort } = {}) {
  const [products, categories] = await Promise.all([
    deps.products.list({ category, query, sort }),
    deps.products.categories(),
  ]);
  return { products: await Promise.all(products.map(present)), categories };
}

export async function getProduct(deps, slug) {
  const product = await deps.products.getBySlug(slug);
  if (!product) return null;
  const related = await deps.products.related(product);
  return { ...(await present(product)), related: await Promise.all(related.map(present)) };
}
