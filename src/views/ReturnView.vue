<script setup lang="ts">
import { CircleAlert, CircleCheck, Loader2, ShieldAlert, ShieldCheck } from '@lucide/vue'

import { computed, onMounted, onUnmounted, ref } from 'vue'

import { RouterLink, useRoute } from 'vue-router'

import BehindTheScenes from '@/components/BehindTheScenes.vue'
import OrderSummary from '@/components/OrderSummary.vue'
import { Button } from '@/components/ui/button'
import { api, isSettled, money, type Order } from '@/lib/api'
import { useCartStore } from '@/stores/cart'

const route = useRoute()
const cart = useCartStore()
const order = ref<Order | null>(null)
const signature = ref<boolean | null>(null)
const notFound = ref(false)
const gaveUp = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
let polls = 0

const orderNumber = computed(() => String(route.query.order || ''))
const state = computed(() => {
  const s = order.value?.status
  if (!s) return 'checking'
  if (isSettled(s)) return 'paid'
  if (s === 'failed') return 'failed'
  return 'checking'
})
const lines = computed(() =>
  (order.value?.items || []).map((i) => ({ key: i.productId, name: i.name, qty: i.qty, unitCents: i.unitPriceCents, imageUrl: i.imageUrl })),
)

function settle() {
  if (state.value === 'paid') {
    cart.clear()
    sessionStorage.removeItem('meridian-pending-order')
  }
  if (state.value !== 'checking') return
  // Not decided yet: the webhook or the next read will tell. Check for about a minute.
  if (++polls > 20) {
    gaveUp.value = true
    return
  }
  timer = setTimeout(async () => {
    order.value = await api<Order>(`/api/orders/${orderNumber.value}?refresh=1`).catch(() => order.value)
    settle()
  }, 3000)
}

onMounted(async () => {
  document.title = 'Your order · Meridian Supply Co.'
  const params: Record<string, string> = {}
  for (const [k, v] of Object.entries(route.query)) params[k] = Array.isArray(v) ? String(v[0] ?? '') : String(v ?? '')
  try {
    const res = await api<{ order: Order; signature: boolean | null }>('/api/checkout/return', {
      method: 'POST',
      body: JSON.stringify({ params }),
    })
    order.value = res.order
    signature.value = res.signature
    settle()
  } catch {
    notFound.value = true
  }
})
onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <main class="container-shop max-w-3xl pt-12">
    <div v-if="notFound" class="py-16 text-center">
      <p class="font-serif text-3xl">We couldn't find that order</p>
      <Button class="mt-6" as-child><RouterLink to="/">Back to the shop</RouterLink></Button>
    </div>

    <template v-else>
      <div class="text-center">
        <CircleCheck v-if="state === 'paid'" class="mx-auto size-14 text-positive" />
        <CircleAlert v-else-if="state === 'failed'" class="mx-auto size-14 text-destructive" />
        <Loader2 v-else class="mx-auto size-14 animate-spin text-muted-foreground" />

        <h1 class="mt-5 text-4xl">
          <template v-if="state === 'paid'">Thank you, {{ order?.customer_name.split(' ')[0] }}!</template>
          <template v-else-if="state === 'failed'">Your payment didn't go through</template>
          <template v-else>Confirming your payment…</template>
        </h1>
        <p class="mx-auto mt-3 max-w-md text-muted-foreground">
          <template v-if="state === 'paid'">
            Your order {{ order?.order_number }} is confirmed. A receipt would go to {{ order?.customer_email }}; in this
            demo, nothing ships.
          </template>
          <template v-else-if="state === 'failed'">
            {{ order?.failure_message }} Nothing was taken from your account, and your cart is just as you left it.
          </template>
          <template v-else-if="gaveUp">
            This is taking longer than usual. Your order page will update as soon as we hear from Obsidian Pay.
          </template>
          <template v-else>We're checking with Obsidian Pay. This usually takes a few seconds.</template>
        </p>

        <div class="mt-8 flex flex-wrap justify-center gap-3">
          <Button v-if="state === 'failed'" size="lg" as-child><RouterLink to="/checkout">Try again</RouterLink></Button>
          <Button v-if="order" size="lg" :variant="state === 'failed' ? 'outline' : 'default'" as-child>
            <RouterLink :to="`/orders/${order.order_number}`">View your order</RouterLink>
          </Button>
          <Button size="lg" variant="outline" as-child><RouterLink to="/shop">Keep shopping</RouterLink></Button>
        </div>
      </div>

      <section v-if="order" class="mt-12 rounded-2xl border bg-card p-6 sm:p-8">
        <div class="flex flex-wrap justify-between gap-2">
          <h2 class="text-xl">Order {{ order.order_number }}</h2>
          <p class="text-sm text-muted-foreground">Delivering to {{ order.ship_to }}</p>
        </div>
        <div class="mt-6"><OrderSummary :lines="lines" :total-cents="order.amount_cents" :currency="order.currency" /></div>
        <p v-if="state === 'paid'" class="mt-6 rounded-lg bg-muted px-4 py-3 text-sm">
          Paid {{ money(order.amount_cents, order.currency) }} with Obsidian Pay<span v-if="order.reference_id">
            · reference <span class="font-mono text-xs">{{ order.reference_id }}</span></span>
        </p>
      </section>

      <p
        v-if="signature !== null"
        class="mt-6 flex items-center justify-center gap-2 text-xs"
        :class="signature ? 'text-positive' : 'text-destructive'"
      >
        <ShieldCheck v-if="signature" class="size-4" />
        <ShieldAlert v-else class="size-4" />
        {{ signature ? "The return from Obsidian Pay was signed and checked." : "The return link's signature didn't match, so we relied only on Obsidian Pay's own record." }}
      </p>

      <div v-if="order" class="mt-6">
        <BehindTheScenes :order-number="order.order_number" :refresh-key="order.status" />
      </div>
    </template>
  </main>
</template>
