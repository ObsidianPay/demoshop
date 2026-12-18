/** Webhook and order-event persistence. This is the ONLY place their SQL lives. */
export class WebhookEventsRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async insert({ source, eventType, signatureOk, payload }) {
    await this.pool.query(
      "INSERT INTO webhook_events (source, event_type, signature_ok, payload) VALUES ($1,$2,$3,$4)",
      [source, eventType, signatureOk, payload],
    );
  }

  async list(limit = 50) {
    const { rows } = await this.pool.query("SELECT * FROM webhook_events ORDER BY created_at DESC LIMIT $1", [limit]);
    return rows;
  }

  async insertOrderEvent({ orderId, kind, summary, detail }) {
    await this.pool.query(
      "INSERT INTO order_events (order_id, kind, summary, detail) VALUES ($1,$2,$3,$4)",
      [orderId, kind, summary, detail],
    );
  }

  async listOrderEvents(orderId) {
    const { rows } = await this.pool.query(
      "SELECT kind, summary, detail, created_at FROM order_events WHERE order_id = $1 ORDER BY id", [orderId]);
    return rows;
  }
}
