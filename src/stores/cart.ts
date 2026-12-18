import { computed, ref } from 'vue'

import { defineStore } from 'pinia'

import type { Product } from '@/lib/api'

export interface CartItem {
  productId: number
  slug: string
  name: string
  category: string
  priceCents: number
  currency: string
  imageUrl: string | null
  qty: number
}

const STORAGE_KEY = 'meridian-cart-v2'
export const MAX_QTY = 10

function load(): CartItem[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as CartItem[]
  } catch {
    return []
  }
}

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>(load())
  const drawerOpen = ref(false)

  const count = computed(() => items.value.reduce((s, i) => s + i.qty, 0))
  const subtotalCents = computed(() => items.value.reduce((s, i) => s + i.qty * i.priceCents, 0))

  const persist = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(items.value))

  function add(product: Product, qty = 1) {
    const existing = items.value.find((i) => i.productId === product.id)
    if (existing) existing.qty = Math.min(MAX_QTY, existing.qty + qty)
    else
      items.value.push({
        productId: product.id,
        slug: product.slug,
        name: product.name,
        category: product.category,
        priceCents: product.price_cents,
        currency: product.currency,
        imageUrl: product.imageUrl,
        qty: Math.min(MAX_QTY, qty),
      })
    persist()
  }

  function setQty(productId: number, qty: number) {
    const item = items.value.find((i) => i.productId === productId)
    if (!item) return
    item.qty = Math.max(0, Math.min(MAX_QTY, qty))
    if (item.qty === 0) items.value = items.value.filter((i) => i.productId !== productId)
    persist()
  }

  function clear() {
    items.value = []
    persist()
  }

  return { items, drawerOpen, count, subtotalCents, add, setQty, clear }
})
