<script setup lang="ts">
import { RefreshCw } from '@lucide/vue'

import { computed, onMounted, ref } from 'vue'

import { RouterLink, useRoute } from 'vue-router'

import BehindTheScenes from '@/components/BehindTheScenes.vue'
import OrderSummary from '@/components/OrderSummary.vue'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { api, isSettled, money, statusLabel, type Order } from '@/lib/api'

const route = useRoute()
const order = ref<Order | null>(null)
const notFound = ref(false)
const refreshing = ref(false)

async function load(refresh = false) {
  refreshing.value = refresh
  try {
    order.value = await api<Order>(`/api/orders/${route.params.orderNumber}${refresh ? '?refresh=1' : ''}`)
    document.title = `Order ${order.value.order_number} · Meridian Supply Co.`
  } catch {
    notFound.value = true
  } finally {
    refreshing.value = false
  }
}
onMounted(() => load(true))

const lines = computed(() =>
  (order.value?.items || []).map((i) => ({ key: i.productId, name: i.name, qty: i.qty, unitCents: i.unitPriceCents, imageUrl: i.imageUrl })),
)
const steps = computed(() => {
  const o = order.value
  if (!o) return []
  const paid = isSettled(o.status)
  return [
    { label: 'Order placed', at: o.created_at, done: true },
    { label: 'Paid with Obsidian Pay', at: o.paid_at, done: paid },
    { label: 'Packed', at: null, done: false, note: 'Demo store: nothing ships' },
    { label: 'Delivered', at: null, done: false },
  ]
})
const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''
const badge = computed(() => {
  const s = order.value?.status
  if (!s) return ''
  if (s === 'failed') return 'bg-destructive/10 text-destructive'
  if (isSettled(s)) return 'bg-accent text-accent-foreground'
  return 'bg-muted text-muted-foreground'
})
</script>

<template>
  <main class="container-shop max-w-4xl pt-10">
    <div v-if="notFound" class="py-16 text-center">
      <p class="font-serif text-3xl">We couldn't find that order</p>
      <Button class="mt-6" as-child><RouterLink to="/">Back to the shop</RouterLink></Button>
    </div>
    <Skeleton v-else-if="!order" class="h-96 w-full rounded-2xl" />

    <template v-else>
      <div class="flex flex-wrap items-center gap-3">
        <h1 class="text-4xl">Order {{ order.order_number }}</h1>
        <span class="rounded-full px-3 py-1 text-xs font-medium" :class="badge">{{ statusLabel[order.status] }}</span>
        <Button variant="ghost" size="sm" class="ml-auto" :disabled="refreshing" @click="load(true)">
          <RefreshCw class="size-4" :class="refreshing && 'animate-spin'" /> Refresh
        </Button>
      </div>
      <p class="mt-2 text-sm text-muted-foreground">
        Placed {{ when(order.created_at) }} by {{ order.customer_name }} · delivering to {{ order.ship_to }}
      </p>

      <p v-if="order.status === 'failed'" class="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm">
        {{ order.failure_message }}
        <RouterLink to="/checkout" class="font-medium underline">Try again</RouterLink>
      </p>

      <ol v-else class="mt-8 grid gap-4 sm:grid-cols-4">
        <li v-for="s in steps" :key="s.label" class="border-t-2 pt-3" :class="s.done ? 'border-primary' : 'border-border'">
          <p class="text-sm font-medium" :class="!s.done && 'text-muted-foreground'">{{ s.label }}</p>
          <p class="text-xs text-muted-foreground">{{ s.at ? when(s.at) : s.note || '' }}</p>
        </li>
      </ol>

      <div class="mt-10 grid items-start gap-6 md:grid-cols-[1fr_300px]">
        <section class="rounded-2xl border bg-card p-6">
          <h2 class="text-xl">Items</h2>
          <div class="mt-5">
            <OrderSummary :lines="lines" :total-cents="order.amount_cents" :currency="order.currency" :refunded-cents="order.refunded_cents" />
          </div>
        </section>
        <section class="space-y-3 rounded-2xl border bg-card p-6 text-sm">
          <h2 class="text-xl">Payment</h2>
          <p class="text-muted-foreground">Obsidian Pay</p>
          <p>{{ statusLabel[order.status] }}: {{ money(order.amount_cents, order.currency) }}</p>
          <p v-if="order.refunded_cents" class="text-positive">Refunded {{ money(order.refunded_cents, order.currency) }}</p>
          <dl v-if="order.payment_id" class="space-y-1 border-t pt-3 text-xs">
            <dt class="text-muted-foreground">Payment ID</dt>
            <dd class="font-mono break-all">{{ order.payment_id }}</dd>
            <template v-if="order.reference_id">
              <dt class="pt-1 text-muted-foreground">Obsidian Pay reference</dt>
              <dd class="font-mono break-all">{{ order.reference_id }}</dd>
            </template>
          </dl>
        </section>
      </div>

      <div class="mt-6">
        <BehindTheScenes :order-number="order.order_number" :refresh-key="order.status" default-open />
      </div>
    </template>
  </main>
</template>
