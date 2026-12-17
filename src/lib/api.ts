export interface Product {
  id: number;
  slug: string;
  name: string;
  description: string;
  price_cents: number;
  currency: string;
  category: string;
  badge: string | null;
  stock: number;
  imageUrl: string | null;
}

export interface OrderItem {
  productId: number;
  qty: number;
  unitPriceCents: number;
  name?: string;
  slug?: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  shipping_address: Record<string, string>;
  amount_cents: number;
  currency: string;
  status: string;
  payment_id: string | null;
  checkout_session_id: string | null;
  payment_kind: string | null;
  items: OrderItem[];
  created_at: string;
}

export interface PublicConfig {
  publishableKey: string;
  sdkUrl: string;
  hsApiBase: string;
  sdkConfigured: boolean;
  currency: string;
  returnUrl: string;
  storeName: string;
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    ...init,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(body.message || `Request failed (${res.status})`), { status: res.status, body });
  }
  return body as T;
}

export const money = (cents: number, currency = "BZD") =>
  new Intl.NumberFormat(undefined, { style: "currency", currency }).format(cents / 100);

export const statusLabel = (status: string) =>
  ({
    pending_payment: "Awaiting payment",
    processing: "Processing",
    paid: "Paid",
    failed: "Failed",
    refunded: "Refunded",
    partially_refunded: "Partially refunded",
  })[status] || status;
