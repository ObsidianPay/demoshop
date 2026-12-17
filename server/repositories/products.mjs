// Prices in BZD cents — kept well under the ~$200 BZD card limit.
const SEED = [
  ["obsidian-75-keyboard", "Obsidian 75 Mechanical Keyboard", "Gasket-mounted 75% board, PBT keycaps, tri-mode connectivity and a machined aluminium case.", 8900, "Keyboards", "Bestseller", "photo-1618384887929-16ec33fab9ef"],
  ["sonus-anc-headphones", "Sonus ANC Headphones", "Adaptive noise cancelling, 40-hour battery and memory-foam earcups tuned for long sessions.", 9900, "Audio", "New", "photo-1505740420928-5e560c06d30e"],
  ["vector-pro-mouse", "Vector Pro Wireless Mouse", "26K DPI sensor, 49 g shell and 90 hours per charge. Zero-drag skates included.", 3900, "Mice", null, "photo-1527864550417-7fd91fc51a46"],
  ["halo-27-monitor", "Halo 27in 4K Creator Monitor", "4K IPS panel, 98% DCI-P3 and a hub with USB-C 90 W power delivery.", 14900, "Displays", "Limited", "photo-1547394765-185e1e68f34e"],
  ["ergoframe-chair", "ErgoFrame Mesh Chair", "Dynamic lumbar support, 4D arms and a breathable woven mesh back.", 12900, "Furniture", null, "photo-1592078615290-033ee584e267"],
  ["lumen-desk-lamp", "Lumen Desk Lamp", "Auto-dimming task light with warm-to-cool tuning and a wireless charging base.", 2900, "Desk", null, "photo-1507473885765-e6ed057f782c"],
  ["fieldback-pack", "Fieldback Tech Pack", "Padded 16in laptop sleeve, magnetic quick-access pocket and recycled shell fabric.", 5900, "Carry", "Bestseller", "photo-1553062407-98eeb64c6a62"],
  ["dockstation-usbc", "DockStation USB-C Hub", "12-in-1 dock: dual 4K HDMI, Ethernet, SD reader and 100 W pass-through charging.", 4900, "Desk", "New", "photo-1499951360447-b19be8fe80f5"],
];

/**
 * Product persistence. This is the ONLY place product SQL lives.
 */
export class ProductsRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async seedIfEmpty() {
    // Upsert the seeded catalogue so price/currency changes in SEED apply
    // to existing databases too (admin-created products are untouched).
    for (const [slug, name, description, price, category, badge, img] of SEED) {
      await this.pool.query(
        `INSERT INTO products (slug,name,description,price_cents,currency,category,badge,image_url,stock)
         VALUES ($1,$2,$3,$4,'BZD',$5,$6,$7,25)
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name, description = EXCLUDED.description,
           price_cents = EXCLUDED.price_cents, currency = EXCLUDED.currency,
           category = EXCLUDED.category, badge = EXCLUDED.badge, image_url = EXCLUDED.image_url`,
        [slug, name, description, price, category, badge, `https://images.unsplash.com/${img}?q=80&w=1200&auto=format&fit=crop`],
      );
    }
  }

  async list({ category, query } = {}) {
    const where = [];
    const vals = [];
    if (category && category !== "All") { vals.push(category); where.push(`category = $${vals.length}`); }
    if (query) { vals.push(`%${query}%`); where.push(`(name ILIKE $${vals.length} OR description ILIKE $${vals.length})`); }
    const { rows } = await this.pool.query(
      `SELECT * FROM products ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY id`, vals);
    return rows;
  }

  async categories() {
    const { rows } = await this.pool.query("SELECT DISTINCT category FROM products ORDER BY category");
    return rows.map((r) => r.category);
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
