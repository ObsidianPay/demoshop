const ORDER_SELECT = `
  SELECT o.*, COALESCE(json_agg(json_build_object(
      'productId', i.product_id, 'qty', i.qty, 'unitPriceCents', i.unit_price_cents,
      'name', p.name, 'slug', p.slug, 'category', p.category, 'imageUrl', p.image_url) ORDER BY i.id)
    FILTER (WHERE i.id IS NOT NULL), '[]') AS items
  FROM orders o
  LEFT JOIN order_items i ON i.order_id = o.id
  LEFT JOIN products p ON p.id = i.product_id`;

/** Order and refund persistence. This is the ONLY place their SQL lives. */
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

  async list(limit = 100) {
    const { rows } = await this.pool.query("SELECT * FROM orders ORDER BY created_at DESC LIMIT $1", [limit]);
    return rows;
  }

  /** A new payment for the order (a retry replaces the previous one). */
  async attachPayment(id, { paymentId, customerId }) {
    await this.pool.query(
      `UPDATE orders SET payment_id = $2, customer_id = $3, payment_kind = 'sdk', status = 'pending_payment',
         error_code = NULL, updated_at = now() WHERE id = $1`,
      [id, paymentId, customerId]);
  }

  /**
   * Applies the payment's state. Returns the status before, or null when nothing changed.
   * A paid or refunded order never goes back to an earlier state.
   */
  async applyPaymentState(id, { status, errorCode = null, referenceId = null }) {
    const { rows } = await this.pool.query(
      `UPDATE orders o SET status = $2, error_code = $3, reference_id = COALESCE($4, o.reference_id),
         paid_at = CASE WHEN $2 = 'paid' AND o.paid_at IS NULL THEN now() ELSE o.paid_at END, updated_at = now()
       FROM (SELECT status AS before FROM orders WHERE id = $1) b
       WHERE o.id = $1 AND o.status <> $2
         AND o.status NOT IN ('paid', 'refunded', 'partially_refunded')
       RETURNING b.before`,
      [id, status, errorCode, referenceId]);
    return rows[0]?.before ?? null;
  }

  /** Takes the order's items out of stock, once. */
  async commitStock(id) {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const { rowCount } = await client.query(
        "UPDATE orders SET stock_committed = true WHERE id = $1 AND NOT stock_committed", [id]);
      if (rowCount) {
        await client.query(
          `UPDATE products p SET stock = GREATEST(p.stock - i.qty, 0)
           FROM order_items i WHERE i.order_id = $1 AND i.product_id = p.id`, [id]);
      }
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
  }

  /** Records a refund's latest state, then recomputes the order's refunded total and status. */
  async upsertRefund({ refundId, orderId, amountCents, status, reason }) {
    await this.pool.query(
      `INSERT INTO refunds (refund_id, order_id, amount_cents, status, reason) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (refund_id) DO UPDATE SET status = EXCLUDED.status, updated_at = now()`,
      [refundId, orderId, amountCents, status, reason]);
    await this.pool.query(
      `UPDATE orders o SET refunded_cents = r.total,
         status = CASE WHEN r.total >= o.amount_cents THEN 'refunded'
                       WHEN r.total > 0 THEN 'partially_refunded' ELSE o.status END,
         updated_at = now()
       FROM (SELECT COALESCE(sum(amount_cents), 0)::int AS total FROM refunds
             WHERE order_id = $1 AND status = 'succeeded') r
       WHERE o.id = $1`, [orderId]);
  }

  async listRefunds(orderId) {
    const { rows } = await this.pool.query(
      "SELECT refund_id, amount_cents, status, reason, created_at FROM refunds WHERE order_id = $1 ORDER BY created_at",
      [orderId]);
    return rows;
  }
}
