const ORDER_SELECT = `
  SELECT o.*, COALESCE(json_agg(json_build_object(
      'productId', i.product_id, 'qty', i.qty, 'unitPriceCents', i.unit_price_cents,
      'name', p.name, 'slug', p.slug, 'category', p.category, 'imageUrl', p.image_url))
    FILTER (WHERE i.id IS NOT NULL), '[]') AS items
  FROM orders o
  LEFT JOIN order_items i ON i.order_id = o.id
  LEFT JOIN products p ON p.id = i.product_id`;

/**
 * Order persistence. This is the ONLY place order SQL lives.
 */
export class OrdersRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async insertWithItems({ id, orderNumber, customerName, customerEmail, shippingAddress, amountCents, currency, lines }) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `INSERT INTO orders (id, order_number, customer_name, customer_email, shipping_address, amount_cents, currency)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [id, orderNumber, customerName, customerEmail, shippingAddress, amountCents, currency],
      );
      for (const line of lines) {
        await client.query(
          "INSERT INTO order_items (order_id, product_id, qty, unit_price_cents) VALUES ($1,$2,$3,$4)",
          [id, line.productId, line.qty, line.unitPriceCents],
        );
      }
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
    return this.getByNumber(orderNumber);
  }

  async getByNumber(orderNumber) {
    const { rows } = await this.pool.query(`${ORDER_SELECT} WHERE o.order_number = $1 GROUP BY o.id`, [orderNumber]);
    return rows[0] || null;
  }

  async getByPaymentId(paymentId) {
    const { rows } = await this.pool.query(`${ORDER_SELECT} WHERE o.payment_id = $1 GROUP BY o.id`, [paymentId]);
    return rows[0] || null;
  }

  async getBySessionOrId(sessionId, orderId) {
    const { rows } = await this.pool.query(
      `${ORDER_SELECT} WHERE o.checkout_session_id = $1 OR o.id::text = $2 GROUP BY o.id`,
      [sessionId, orderId || ""],
    );
    return rows[0] || null;
  }

  async list(limit = 100) {
    const { rows } = await this.pool.query("SELECT * FROM orders ORDER BY created_at DESC LIMIT $1", [limit]);
    return rows;
  }

  /** Generic status/field update used by command handlers. */
  async update(id, status, patch = {}) {
    const sets = ["status = $2", "updated_at = now()"];
    const vals = [id, status];
    const columns = [
      ["payment_id", "paymentId"],
      ["checkout_session_id", "checkoutSessionId"],
      ["payment_kind", "paymentKind"],
      ["customer_id", "customerId"],
    ];
    for (const [col, key] of columns) {
      if (patch[key] !== undefined) { vals.push(patch[key]); sets.push(`${col} = $${vals.length}`); }
    }
    await this.pool.query(`UPDATE orders SET ${sets.join(", ")} WHERE id = $1`, vals);
  }
}
