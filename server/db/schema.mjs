import { pool } from "./pool.mjs";
import { ProductsRepository } from "../repositories/products.mjs";

/** Idempotent schema creation and upgrades. Data access lives in repositories/. */
export async function initSchema() {
  if (!pool) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      price_cents INT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'BZD',
      category TEXT NOT NULL DEFAULT 'General',
      badge TEXT,
      stock INT NOT NULL DEFAULT 100,
      image_url TEXT,
      image_key TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    ALTER TABLE products ADD COLUMN IF NOT EXISTS highlights JSONB NOT NULL DEFAULT '[]';

    CREATE TABLE IF NOT EXISTS orders (
      id UUID PRIMARY KEY,
      order_number TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      shipping_address JSONB NOT NULL DEFAULT '{}',
      amount_cents INT NOT NULL,
      currency TEXT NOT NULL DEFAULT 'BZD',
      status TEXT NOT NULL DEFAULT 'pending_payment',
      payment_id TEXT,
      checkout_session_id TEXT,
      payment_kind TEXT,
      customer_id TEXT,
      metadata JSONB NOT NULL DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS refunded_cents INT NOT NULL DEFAULT 0;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS error_code TEXT;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS reference_id TEXT;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;
    ALTER TABLE orders ADD COLUMN IF NOT EXISTS stock_committed BOOLEAN NOT NULL DEFAULT false;
    CREATE INDEX IF NOT EXISTS orders_payment_id ON orders (payment_id);

    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INT NOT NULL REFERENCES products(id),
      qty INT NOT NULL,
      unit_price_cents INT NOT NULL
    );

    -- Refunds, one row per refund_id, kept current by the admin call and by webhooks.
    CREATE TABLE IF NOT EXISTS refunds (
      refund_id TEXT PRIMARY KEY,
      order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      amount_cents INT NOT NULL,
      status TEXT NOT NULL,
      reason TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    -- What the integration did for an order, shown on its page ("Behind the scenes").
    CREATE TABLE IF NOT EXISTS order_events (
      id SERIAL PRIMARY KEY,
      order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      summary TEXT NOT NULL,
      detail JSONB NOT NULL DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS order_events_order ON order_events (order_id, id);

    CREATE TABLE IF NOT EXISTS webhook_events (
      id SERIAL PRIMARY KEY,
      source TEXT NOT NULL,
      event_type TEXT,
      signature_ok BOOLEAN,
      payload JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );`);
  await new ProductsRepository(pool).seedIfEmpty();
}
