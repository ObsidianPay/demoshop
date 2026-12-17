<script setup lang="ts">
import { AlertTriangle, CheckCircle2, Loader2, ReceiptText, ShieldCheck, XCircle } from 'lucide-vue-next'

import { computed, onMounted, onUnmounted, ref } from 'vue'

import { useRoute } from 'vue-router'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { api, money, statusLabel, type Order } from '@/lib/api'
import { useCartStore } from '@/stores/cart'

const route = useRoute()
const cart = useCartStore()
const order = ref<Order | null>(null)
const loading = ref(true)
const error = ref('')
let timer: ReturnType<typeof setInterval> | undefined
let attempts = 0

// Hyperswitch appends ?payment_id&status&signature (or
// payment_intent_client_secret on the polling flow). We only use these to
// LOCATE the order — the authoritative status is re-fetched server-side.
const returnParams = computed(() => ({
  status: String(route.query.status || ''),
  payment_id: String(route.query.payment_id || ''),
  sessionId: String(route.query.sessionId || ''),
}))

const orderNumber = computed(
  () => String(route.query.order_id || sessionStorage.getItem('demoshop-last-order') || ''),
)

// If Hyperswitch signed this redirect (signature + signature_algorithm
// params), verify it server-side with the merchant signing key.
const signatureState = ref<null | boolean>(null)
async function verifySignature() {
  if (!route.query.signature) return
  try {
    const params: Record<string, string> = {}
    for (const [k, v] of Object.entries(route.query)) params[k] = Array.isArray(v) ? v[0] || '' : String(v || '')
    const res = await api<{ present: boolean; valid: boolean | null }>('/api/checkout/verify-return', {
      method: 'POST',
      body: JSON.stringify({ params }),
    })
    signatureState.value = res.valid
  } catch {
    signatureState.value = null
  }
}

async function refresh() {
  if (!orderNumber.value) { loading.value = false; return }
  try {
    const fresh = await api<Order>(`/api/orders/${orderNumber.value}?refresh=1`)
    order.value = fresh
    if (fresh.status === 'paid') {
      cart.clear()
      sessionStorage.removeItem('demoshop-last-order')
      stop()
    } else if (fresh.status === 'failed' || fresh.status === 'refunded') {
      stop()
    } else if (++attempts > 12) {
      stop()
    }
  } catch (e) {
    error.value = (e as Error).message
    stop()
  } finally {
    loading.value = false
  }
}

function stop() {
  if (timer) clearInterval(timer)
}

onMounted(() => {
  refresh()
  verifySignature()
  timer = setInterval(refresh, 3000)
})
onUnmounted(stop)
</script>

<template>
  <main class="mx-auto w-full max-w-xl px-4 py-10">
    <Card>
      <CardHeader class="text-center">
        <div class="mx-auto">
          <Loader2 v-if="loading || order?.status === 'processing' || order?.status === 'pending_payment'" class="size-12 animate-spin text-muted-foreground" />
          <XCircle v-else-if="order?.status === 'failed'" class="size-12 text-destructive" />
          <CheckCircle2 v-else class="size-12 text-positive" />
        </div>
        <CardTitle class="text-2xl">
          {{
            order?.status === 'paid'
              ? 'Payment successful'
              : order?.status === 'failed'
                ? 'Payment failed'
                : 'Confirming your payment…'
          }}
        </CardTitle>
        <CardDescription>
          <template v-if="order">
            Order <code>{{ order.order_number }}</code> · {{ statusLabel(order.status) }}
            <span v-if="order.payment_kind"> · via {{ order.payment_kind }}</span>
          </template>
          <template v-else>Verifying with Obsidian Pay server-side — return parameters are never trusted on their own.</template>
        </CardDescription>
      </CardHeader>
      <CardContent class="space-y-4">
        <p v-if="returnParams.payment_id" class="text-xs break-words text-muted-foreground">
          Redirect said: payment_id={{ returnParams.payment_id }}<span v-if="returnParams.status"> · status={{ returnParams.status }}</span>
        </p>
        <p v-if="signatureState === true" class="flex items-center gap-1.5 text-xs text-positive">
          <ShieldCheck class="size-3.5" /> Payment verified securely.
        </p>
        <p v-else-if="signatureState === false" class="flex items-center gap-1.5 text-xs text-destructive">
          <AlertTriangle class="size-3.5" /> We're double-checking this payment with the processor.
        </p>
        <p v-if="error" class="text-sm text-destructive">{{ error }}</p>

        <div v-if="order" class="space-y-1.5 rounded-lg bg-muted/60 p-4 text-sm">
          <p class="flex justify-between"><span class="text-muted-foreground">Items</span><span>{{ order.items?.length || 0 }}</span></p>
          <p v-if="order.payment_id" class="flex justify-between gap-4">
            <span class="text-muted-foreground">Payment ID</span><span class="truncate font-mono text-xs">{{ order.payment_id }}</span>
          </p>
          <p v-if="order.checkout_session_id" class="flex justify-between gap-4">
            <span class="text-muted-foreground">Session</span><span class="truncate font-mono text-xs">{{ order.checkout_session_id }}</span>
          </p>
          <p class="flex justify-between border-t pt-1.5 font-semibold">
            <span>Total</span><span>{{ money(order.amount_cents, order.currency) }}</span>
          </p>
        </div>

        <div class="flex flex-col gap-2 sm:flex-row">
          <Button v-if="orderNumber" class="flex-1" as-child>
            <RouterLink :to="`/orders/${orderNumber}`"><ReceiptText class="size-4" /> Track order</RouterLink>
          </Button>
          <Button variant="outline" class="flex-1" as-child>
            <RouterLink to="/">{{ order?.status === 'paid' ? 'Continue shopping' : 'Back to shop' }}</RouterLink>
          </Button>
          <Button v-if="order?.status === 'failed'" class="flex-1" as-child>
            <RouterLink to="/checkout">Try again</RouterLink>
          </Button>
        </div>
      </CardContent>
    </Card>
  </main>
</template>
