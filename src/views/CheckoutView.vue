<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */
import { AlertTriangle, Check, CreditCard, Loader2, Lock, Save, Trash2 } from 'lucide-vue-next'

import { onMounted, reactive, ref } from 'vue'

import { useRouter } from 'vue-router'

import { toast } from 'vue-sonner'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api, money, type Order, type PublicConfig } from '@/lib/api'
import { loadHyper } from '@/lib/hyper'
import { useCartStore } from '@/stores/cart'

const cart = useCartStore()
const router = useRouter()
const config = ref<PublicConfig | null>(null)
const busy = ref('')
const error = ref('')
const orderNumber = ref(sessionStorage.getItem('demoshop-last-order') || '')
const sdkReady = ref(false)
const sdkFailed = ref(false)
const lockedTotalCents = ref<number | null>(null)
let hyper: any = null
let elements: any = null
let intent: { paymentId: string; clientSecret: string } | null = null

const form = reactive({
  customerName: '',
  customerEmail: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  zip: '',
  country: 'BZ',
})

const fallbackCard = reactive({ number: '', expMonth: '', expYear: '', cvc: '', holderName: '', type: 'credit' })

const DETAILS_STORAGE_KEY = 'meridian-checkout-details-v1'
const hasSavedDetails = ref(false)

function loadSavedDetails() {
  try {
    const raw = localStorage.getItem(DETAILS_STORAGE_KEY)
    if (!raw) return
    const saved = JSON.parse(raw) as Partial<typeof form>
    Object.assign(form, saved, { country: 'BZ' })
    hasSavedDetails.value = true
  } catch {
    hasSavedDetails.value = false
  }
}

function saveDetails() {
  if (!form.customerName.trim() || !form.customerEmail.includes('@')) {
    toast.error('Enter your name and email before saving.')
    return
  }
  localStorage.setItem(DETAILS_STORAGE_KEY, JSON.stringify({ ...form, country: 'BZ' }))
  hasSavedDetails.value = true
  toast.success('Details saved on this device.')
}

function clearSavedDetails() {
  localStorage.removeItem(DETAILS_STORAGE_KEY)
  hasSavedDetails.value = false
  toast.success('Saved details removed.')
}

onMounted(async () => {
  loadSavedDetails()
  try {
    config.value = await api<PublicConfig>('/api/config')
  } catch {
    config.value = null
  }
})

function cartMatchesOrder(order: Order) {
  if (order.amount_cents !== cart.subtotalCents) return false
  if (!order.items || order.items.length !== cart.items.length) return false
  return cart.items.every((ci) => {
    const oi = order.items.find((i) => i.productId === ci.productId)
    return oi !== undefined && oi.qty === ci.qty
  })
}

async function ensureOrder(): Promise<string> {
  if (orderNumber.value) {
    const existing = await api<Order>(`/api/orders/${orderNumber.value}`).catch(() => null)
    // Only reuse the saved pending order if it still matches the cart —
    // otherwise the payment intent would carry a stale total.
    if (existing && existing.status === 'pending_payment' && cartMatchesOrder(existing)) {
      return existing.order_number
    }
    orderNumber.value = ''
    sessionStorage.removeItem('demoshop-last-order')
  }
  const order = await api<Order>('/api/orders', {
    method: 'POST',
    body: JSON.stringify({
      customerName: form.customerName,
      customerEmail: form.customerEmail,
      shippingAddress: {
        line1: form.line1, line2: form.line2, city: form.city,
        state: form.state, zip: form.zip, country: form.country,
      },
      items: cart.items.map((i) => ({ productId: i.productId, qty: i.qty })),
    }),
  })
  orderNumber.value = order.order_number
  sessionStorage.setItem('demoshop-last-order', order.order_number)
  return order.order_number
}

const CARD_LIMIT_CENTS = 20000 // ~$200 BZD platform card limit

function validateDetails() {
  if (!form.customerName.trim() || !form.customerEmail.includes('@')) {
    error.value = 'Please enter your name and a valid email.'
    return false
  }
  if (cart.items.length === 0) {
    error.value = 'Your cart is empty.'
    return false
  }
  if (cart.subtotalCents > CARD_LIMIT_CENTS) {
    error.value = `This order is ${money(cart.subtotalCents)}, over the $200.00 BZD card limit. Please remove an item and check out again.`
    return false
  }
  error.value = ''
  return true
}

/** Embedded Hyperswitch SDK elements. */
async function loadSdk() {
  if (!validateDetails()) return
  if (!config.value?.sdkConfigured) {
    error.value = 'Embedded SDK is not configured on the server (missing ObsidianPay keys).'
    return
  }
  busy.value = 'sdk-load'
  sdkFailed.value = false
  try {
    const num = await ensureOrder()
    intent = await api<{ paymentId: string; clientSecret: string }>('/api/payments/intent', {
      method: 'POST',
      body: JSON.stringify({ orderNumber: num }),
    })
    const Hyper = await loadHyper(config.value.sdkUrl)
    hyper = Hyper(config.value.publishableKey, { customBackendUrl: config.value.hsApiBase })
    elements = hyper.elements({ clientSecret: intent!.clientSecret })
    const element = elements.create('payment')
    element.mount('#hyper-element')
    lockedTotalCents.value = cart.subtotalCents
    sdkReady.value = true
  } catch (e) {
    sdkFailed.value = true
    error.value = `Secure payment couldn't be loaded (${(e as Error).message}). You can enter your card below instead.`
  } finally {
    busy.value = ''
  }
}

async function confirmSdk() {
  if (!hyper || !elements) return
  busy.value = 'sdk-confirm'
  try {
    const result = hyper.confirmPayment({
      elements,
      confirmParams: { return_url: `${window.location.origin}/checkout/return?order_id=${orderNumber.value}` },
    })
    if (result && typeof result.then === 'function') await result
  } catch (e) {
    error.value = `Payment was not completed: ${(e as Error).message}`
  } finally {
    busy.value = ''
  }
}

/** Fallback (SDK unreachable): server-side confirm with the publishable key. Demo only. */
async function confirmFallback() {
  if (!intent) return
  busy.value = 'fallback'
  try {
    const payment = await api<any>('/api/payments/confirm-proxy', {
      method: 'POST',
      body: JSON.stringify({ paymentId: intent.paymentId, clientSecret: intent.clientSecret, card: fallbackCard }),
    })
    const redirect = payment.next_action?.redirect_to_url?.url || payment.next_action?.redirect_to_url
    if (redirect) {
      window.location.assign(redirect)
      return
    }
    router.push(`/checkout/return?order_id=${orderNumber.value}&payment_id=${payment.payment_id}&status=${payment.status}`)
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    busy.value = ''
  }
}
</script>

<template>
  <main class="mx-auto w-full max-w-6xl px-4 py-6 sm:py-8">
    <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Checkout</h1>

    <div v-if="cart.items.length === 0 && !orderNumber" class="mt-6">
      <p class="text-muted-foreground">Your cart is empty.</p>
      <Button class="mt-4" as-child><RouterLink to="/">Browse products</RouterLink></Button>
    </div>

    <div v-else class="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_360px]">
      <div class="min-w-0 space-y-6">
        <!-- Customer details -->
        <Card>
          <CardHeader>
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>Your details</CardTitle>
                <CardDescription>We pass these to the payment provider so your receipt shows the right name and address.</CardDescription>
              </div>
              <div class="flex items-center gap-2">
                <span v-if="hasSavedDetails" class="flex items-center gap-1 text-xs text-positive">
                  <Check class="size-3.5" /> Saved on this device
                </span>
                <Button type="button" variant="outline" size="sm" @click="saveDetails">
                  <Save class="size-4" /> Save my details
                </Button>
                <Button v-if="hasSavedDetails" type="button" variant="ghost" size="icon" title="Remove saved details" @click="clearSavedDetails">
                  <Trash2 class="size-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label for="name">Full name</Label>
              <Input id="name" v-model="form.customerName" autocomplete="name" />
            </div>
            <div class="space-y-1.5">
              <Label for="email">Email</Label>
              <Input id="email" v-model="form.customerEmail" type="email" autocomplete="email" />
            </div>
            <div class="space-y-1.5 sm:col-span-2">
              <Label for="line1">Street address</Label>
              <Input id="line1" v-model="form.line1" autocomplete="street-address" />
            </div>
            <div class="space-y-1.5 sm:col-span-2">
              <Label for="line2">Apartment / suite (optional)</Label>
              <Input id="line2" v-model="form.line2" />
            </div>
            <div class="space-y-1.5">
              <Label for="city">City</Label>
              <Input id="city" v-model="form.city" autocomplete="address-level2" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div class="space-y-1.5">
                <Label for="state">State</Label>
                <Input id="state" v-model="form.state" autocomplete="address-level1" />
              </div>
              <div class="space-y-1.5">
                <Label for="zip">ZIP</Label>
                <Input id="zip" v-model="form.zip" autocomplete="postal-code" />
              </div>
            </div>
            <div class="space-y-1.5">
              <Label for="country">Country</Label>
              <Input id="country" v-model="form.country" disabled readonly class="bg-muted" />
            </div>
          </CardContent>
        </Card>

        <Alert v-if="error" variant="destructive">
          <AlertTriangle class="size-4" />
          <AlertTitle>Checkout problem</AlertTitle>
          <AlertDescription class="break-words">{{ error }}</AlertDescription>
        </Alert>

        <!-- Payment (embedded Hyperswitch SDK) -->
        <Card>
          <CardHeader>
            <CardTitle>Payment</CardTitle>
            <CardDescription>Your card details are entered securely with our payment processor — they never touch this shop.</CardDescription>
          </CardHeader>
          <CardContent>
            <div class="w-full space-y-3">
                <p class="text-sm text-muted-foreground">
                  Pay by card, or choose “Pay with Obsidian” after loading payment. Either way, your card
                  details are entered securely with our payment processor — never on this site.
                </p>
                <template v-if="!sdkReady && !sdkFailed">
                  <Button class="w-full sm:w-auto" size="lg" :disabled="busy === 'sdk-load'" @click="loadSdk">
                    <Loader2 v-if="busy === 'sdk-load'" class="size-4 animate-spin" />
                    <CreditCard v-else class="size-4" />
                    Load card payment
                  </Button>
                </template>
                <div v-show="sdkReady" id="hyper-element" class="min-h-40 w-full overflow-hidden rounded-lg border p-2" />
                <Button v-if="sdkReady" class="w-full sm:w-auto" size="lg" :disabled="busy === 'sdk-confirm'" @click="confirmSdk">
                  <Loader2 v-if="busy === 'sdk-confirm'" class="size-4 animate-spin" />
                  <Lock v-else class="size-4" />
                  Pay {{ money(lockedTotalCents ?? cart.subtotalCents) }}
                </Button>

                <!-- Fallback if HyperLoader.js is unreachable -->
                <form v-if="sdkFailed" class="space-y-3 rounded-lg border border-dashed p-4" @submit.prevent="confirmFallback">
                  <p class="text-sm font-medium">Pay by card</p>
                  <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div class="space-y-1.5 sm:col-span-2">
                      <Label>Card number</Label>
                      <Input v-model="fallbackCard.number" inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242" />
                    </div>
                    <div class="space-y-1.5">
                      <Label>Expiry month</Label>
                      <Input v-model="fallbackCard.expMonth" inputmode="numeric" placeholder="12" autocomplete="cc-exp-month" />
                    </div>
                    <div class="space-y-1.5">
                      <Label>Expiry year</Label>
                      <Input v-model="fallbackCard.expYear" inputmode="numeric" placeholder="2030" autocomplete="cc-exp-year" />
                    </div>
                    <div class="space-y-1.5">
                      <Label>CVC</Label>
                      <Input v-model="fallbackCard.cvc" inputmode="numeric" autocomplete="cc-csc" />
                    </div>
                    <div class="space-y-1.5">
                      <Label>Name on card</Label>
                      <Input v-model="fallbackCard.holderName" autocomplete="cc-name" />
                    </div>
                  </div>
                  <Button type="submit" :disabled="busy === 'fallback'">
                    <Loader2 v-if="busy === 'fallback'" class="size-4 animate-spin" />
                    Pay {{ money(cart.subtotalCents) }}
                  </Button>
                </form>
            </div>
          </CardContent>
        </Card>
      </div>

      <!-- Summary -->
      <Card class="lg:sticky lg:top-20">
        <CardHeader>
          <CardTitle>Order summary</CardTitle>
          <CardDescription v-if="orderNumber">Order {{ orderNumber }} created — amount is locked server-side.</CardDescription>
        </CardHeader>
        <CardContent class="space-y-3">
          <ul class="space-y-2 text-sm">
            <li v-for="item in cart.items" :key="item.productId" class="flex items-center gap-2">
              <img v-if="item.imageUrl" :src="item.imageUrl" :alt="item.name" class="size-10 rounded object-cover" />
              <span v-else class="size-10 rounded bg-muted" />
              <span class="min-w-0 flex-1 truncate">{{ item.name }} <span class="text-muted-foreground">×{{ item.qty }}</span></span>
              <span>{{ money(item.priceCents * item.qty, item.currency) }}</span>
            </li>
          </ul>
          <div class="flex items-center justify-between border-t pt-3 font-semibold">
            <span>Total</span>
            <span>{{ money(cart.subtotalCents) }}</span>
          </div>
          <Alert v-if="cart.subtotalCents > CARD_LIMIT_CENTS" variant="destructive">
            <AlertTriangle class="size-4" />
            <AlertDescription>
              Over the $200.00 BZD card limit — please remove an item before paying.
            </AlertDescription>
          </Alert>
          <p class="text-xs text-muted-foreground">Secure checkout · 30-day returns</p>
        </CardContent>
      </Card>
    </div>
  </main>
</template>
