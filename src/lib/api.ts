export interface Product {
  id: number
  slug: string
  name: string
  description: string
  price_cents: number
  currency: string
  category: string
  badge: string | null
  stock: number
  imageUrl: string | null
  highlights: string[]
  related?: Product[]
}

export interface Category {
  category: string
  count: number
}

export interface OrderItem {
  productId: number
  qty: number
  unitPriceCents: number
  name: string
  slug: string
  category: string
  imageUrl: string | null
}

export type OrderStatus =
  | 'pending_payment'
  | 'awaiting_confirmation'
  | 'processing'
  | 'paid'
  | 'failed'
  | 'partially_refunded'
  | 'refunded'

export interface Order {
  order_number: string
  status: OrderStatus
  customer_name: string
  customer_email: string
  ship_to: string
  amount_cents: number
  refunded_cents: number
  currency: string
  payment_id: string | null
  reference_id: string | null
  error_code: string | null
  failure_message: string | null
  items: OrderItem[]
  created_at: string
  paid_at: string | null
}

export interface OrderEvent {
  kind: string
  summary: string
  detail: Record<string, unknown>
  created_at: string
}

export interface PublicConfig {
  publishableKey: string
  sdkUrl: string
  apiUrl: string
  paymentsConfigured: boolean
  currency: string
  returnUrl: string
  testMode: boolean
  sourceUrl: string
  docsUrl: string
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message)
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(body.message || `Something went wrong (${res.status}).`, res.status, body.error)
  return body as T
}

let configPromise: Promise<PublicConfig> | null = null
export const getConfig = () => (configPromise ??= api<PublicConfig>('/api/config'))

export const money = (cents: number, currency = 'BZD') => {
  const amount = (cents / 100).toLocaleString('en-BZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return currency === 'BZD' ? `BZ$${amount}` : currency === 'USD' ? `US$${amount}` : `${amount} ${currency}`
}

export const statusLabel: Record<OrderStatus, string> = {
  pending_payment: 'Awaiting payment',
  awaiting_confirmation: 'Confirming payment',
  processing: 'Confirming payment',
  paid: 'Paid',
  failed: 'Payment failed',
  partially_refunded: 'Partly refunded',
  refunded: 'Refunded',
}

export const isSettled = (s: OrderStatus) => ['paid', 'partially_refunded', 'refunded'].includes(s)
