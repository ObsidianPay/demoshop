const unsplash = (id) => `https://images.unsplash.com/${id}?q=80&w=1200&auto=format&fit=crop`;

// The catalogue, in BZD cents. Two inexpensive items make it easy to try a real payment
// with a small amount.
const SEED = [
  {
    slug: "meridian-75-keyboard", name: "Meridian 75 Mechanical Keyboard", category: "Keyboards", badge: "Bestseller",
    price: 18900, image: unsplash("photo-1618384887929-16ec33fab9ef"),
    description: "A compact 75% board with a gasket-mounted plate, PBT keycaps and hot-swap switches. Connects by cable, Bluetooth or 2.4 GHz.",
    highlights: ["Hot-swap switches", "Bluetooth, 2.4 GHz and USB-C", "4,000 mAh battery", "Mac and Windows layouts"],
  },
  {
    slug: "glow-low-profile-keyboard", name: "Glow Low-Profile Keyboard", category: "Keyboards", badge: null,
    price: 12900, image: unsplash("photo-1547394765-185e1e68f34e"),
    description: "Full-size and slim, with soft per-key backlighting that dims when you stop typing. Quiet enough for shared rooms.",
    highlights: ["Low-profile switches", "Adjustable backlight", "Full-size with number pad", "Braided USB-C cable"],
  },
  {
    slug: "sonus-anc-headphones", name: "Sonus ANC Headphones", category: "Audio", badge: "New",
    price: 19900, image: unsplash("photo-1505740420928-5e560c06d30e"),
    description: "Adaptive noise cancelling, 40 hours of battery and memory-foam ear cushions made for long days.",
    highlights: ["Adaptive noise cancelling", "40-hour battery", "Fast charge: 10 min for 5 h", "Folds flat into its case"],
  },
  {
    slug: "vector-wireless-mouse", name: "Vector Wireless Mouse", category: "Mice", badge: null,
    price: 3900, image: unsplash("photo-1527864550417-7fd91fc51a46"),
    description: "A light, quiet mouse that fits either hand and runs for months on one AA battery.",
    highlights: ["Silent buttons", "Ambidextrous shape", "Up to 12 months per battery", "Nano receiver stores inside"],
  },
  {
    slug: "nordic-desk-chair", name: "Nordic Desk Chair", category: "Furniture", badge: null,
    price: 16900, image: unsplash("photo-1592078615290-033ee584e267"),
    description: "A moulded seat on solid oak legs. Comfortable for an afternoon's work, good-looking enough for the dining table.",
    highlights: ["Solid oak legs", "Padded moulded seat", "Felt floor protectors", "Ships flat, assembles in 10 minutes"],
  },
  {
    slug: "arc-task-lamp", name: "Arc Task Lamp", category: "Desk", badge: null,
    price: 7900, image: unsplash("photo-1507473885765-e6ed057f782c"),
    description: "A steel lamp with a tilting shade that puts light exactly where you're working. Warm LED bulb included.",
    highlights: ["Tilting steel shade", "Warm 2,700 K LED bulb", "Inline switch", "1.8 m fabric cable"],
  },
  {
    slug: "fieldback-pack", name: "Fieldback Tech Pack", category: "Carry", badge: "Bestseller",
    price: 11900, image: unsplash("photo-1553062407-98eeb64c6a62"),
    description: "A padded pack for a 16-inch laptop, with a quick-access pocket and a recycled, water-resistant shell.",
    highlights: ["Fits 16-inch laptops", "Water-resistant shell", "Luggage pass-through", "Lifetime repairs"],
  },
  {
    slug: "meridian-sticker-pack", name: "Meridian Sticker Pack", category: "Extras", badge: "Under $10",
    price: 500, image: "/products/sticker-pack.svg",
    description: "Six matte vinyl stickers for your laptop, water bottle or notebook.",
    highlights: ["Six designs", "Matte, waterproof vinyl", "Leaves no residue"],
  },
  {
    slug: "meridian-gift-card", name: "Meridian Gift Card", category: "Extras", badge: null,
    price: 1000, image: "/products/gift-card.svg",
    description: "BZ$10 to spend on anything in the shop, emailed straight away.",
    highlights: ["Emailed instantly", "Never expires", "Use across several orders"],
  },
];

// Earlier versions seeded these; their photos didn't match them, so they're hidden.
const RETIRED = ["obsidian-75-keyboard", "halo-27-monitor", "ergoframe-chair", "dockstation-usbc", "lumen-desk-lamp", "vector-pro-mouse"];

const SORTS = {
  featured: "badge IS NULL, id",
  "price-asc": "price_cents, id",
  "price-desc": "price_cents DESC, id",
  newest: "created_at DESC, id DESC",
};

/** Product persistence. This is the ONLY place product SQL lives. */
export class ProductsRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async seedIfEmpty() {
    // Upsert, so catalogue changes here reach existing databases. Admin-created products
    // are left alone.
    for (const p of SEED) {
      await this.pool.query(
        `INSERT INTO products (slug,name,description,price_cents,currency,category,badge,image_url,highlights,stock)
         VALUES ($1,$2,$3,$4,'BZD',$5,$6,$7,$8,40)
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name, description = EXCLUDED.description,
           price_cents = EXCLUDED.price_cents, currency = EXCLUDED.currency,
           category = EXCLUDED.category, badge = EXCLUDED.badge,
           image_url = EXCLUDED.image_url, highlights = EXCLUDED.highlights`,
        [p.slug, p.name, p.description, p.price, p.category, p.badge, p.image, JSON.stringify(p.highlights)],
      );
    }
    await this.pool.query("UPDATE products SET stock = 0 WHERE slug = ANY($1)", [RETIRED]);
    // A demo shouldn't run out: top seeded stock back up.
    await this.pool.query("UPDATE products SET stock = 40 WHERE slug = ANY($1) AND stock < 5", [SEED.map((p) => p.slug)]);
  }

  async list({ category, query, sort } = {}) {
    const where = ["NOT (slug = ANY($1))"];
    const vals = [RETIRED];
    if (category && category !== "All") { vals.push(category); where.push(`category = $${vals.length}`); }
    if (query) { vals.push(`%${query}%`); where.push(`(name ILIKE $${vals.length} OR description ILIKE $${vals.length})`); }
    const order = SORTS[sort] || SORTS.featured;
    const { rows } = await this.pool.query(`SELECT * FROM products WHERE ${where.join(" AND ")} ORDER BY ${order}`, vals);
    return rows;
  }

  async categories() {
    const { rows } = await this.pool.query(
      "SELECT category, count(*)::int AS count FROM products WHERE NOT (slug = ANY($1)) GROUP BY category ORDER BY category",
      [RETIRED]);
    return rows;
  }

  async related(product, limit = 4) {
    const { rows } = await this.pool.query(
      `SELECT * FROM products WHERE id <> $1 AND NOT (slug = ANY($2))
       ORDER BY (category = $3) DESC, id LIMIT $4`,
      [product.id, RETIRED, product.category, limit]);
    return rows;
  }

  async getBySlug(slug) {
    const { rows } = await this.pool.query("SELECT * FROM products WHERE slug = $1", [slug]);
    return rows[0] || null;
  }

  async getById(id) {
    const { rows } = await this.pool.query("SELECT * FROM products WHERE id = $1", [id]);
    return rows[0] || null;
  }

  async insert(p) {
    const { rows } = await this.pool.query(
      `INSERT INTO products (slug,name,description,price_cents,currency,category,badge,stock,image_url,image_key)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [p.slug, p.name, p.description, p.priceCents, p.currency, p.category, p.badge, p.stock, p.imageUrl, p.imageKey],
    );
    return rows[0];
  }
}
