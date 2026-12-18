<script setup lang="ts">
/* eslint-disable @typescript-eslint/no-explicit-any */
import { AlertTriangle, Loader2, Lock, Pencil, RotateCcw } from '@lucide/vue'

import { computed, nextTick, onMounted, reactive, ref } from 'vue'

import { RouterLink } from 'vue-router'

import HowPayingWorks from '@/components/HowPayingWorks.vue'
import ObsidianMark from '@/components/ObsidianMark.vue'
import OrderSummary from '@/components/OrderSummary.vue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { api, getConfig, money, type Order, type PublicConfig } from '@/lib/api'
import { loadHyper } from '@/lib/hyper'
import { useCartStore } from '@/stores/cart'

const DISTRICTS = ['Belize', 'Cayo', 'Corozal', 'Orange Walk', 'Stann Creek', 'Toledo']
const DETAILS_KEY = 'meridian-checkout-details'
const PENDING_KEY = 'meridian-pending-order'

const cart = useCartStore()
const config = ref<PublicConfig | null>(null)
const step = ref<'details' | 'payment'>('details')
const busy = ref<'' | 'continue' | 'form' | 'pay'>('')
const error = ref('')
const formError = ref('')
const order = ref<Order | null>(null)
const formReady = ref(false)
const submitted = ref(false)

const details = reactive({
  email: '',
  name: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  district: '',
})

let hyper: any = null
let elements: any = null

onMounted(async () => {
  try {
    Object.assign(details, JSON.parse(localStorage.getItem(DETAILS_KEY) || '{}'))
  } catch {
    /* start empty */
  }
  config.value = await getConfig().catch(() => null)
})

const lines = computed(() =>
  cart.items.map((i) => ({ key: i.productId, name: i.name, qty: i.qty, unitCents: i.priceCents, imageUrl: i.imageUrl })),
)
const emailOk = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email.trim()))
const missing = computed(() => {
  const m: string[] = []
  if (!emailOk.value) m.push('email')
  if (!details.name.trim()) m.push('name')
  if (!details.line1.trim()) m.push('line1')
  if (!details.city.trim()) m.push('city')
  if (!details.district) m.push('district')
  return m
})
const invalid = (field: string) => submitted.value && missing.value.includes(field)

// The same cart and details reuse the order already created for them, with a new payment.
const signature = () =>
  JSON.stringify([cart.items.map((i) => [i.productId, i.qty]), details.email.trim(), details.name.trim(), details.line1, details.city, details.district])

async function continueToPayment() {
  submitted.value = true
  error.value = ''
  if (missing.value.length) return
  if (!config.value?.paymentsConfigured) {
    error.value = "This store isn't set up to take payments right now."
    return
  }
  busy.value = 'continue'
  localStorage.setItem(DETAILS_KEY, JSON.stringify(details))
  try {
    const pending = JSON.parse(sessionStorage.getItem(PENDING_KEY) || 'null')
    let current: Order | null = null
    if (pending?.signature === signature()) {
      current = await api<Order>(`/api/orders/${pending.orderNumber}`).catch(() => null)
      if (current && !['pending_payment', 'awaiting_confirmation', 'failed'].includes(current.status)) current = null
    }
    if (!current) {
      current = await api<Order>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName: details.name,
          customerEmail: details.email,
          shippingAddress: { line1: details.line1, line2: details.line2, city: details.city, district: details.district, phone: details.phone },
          items: cart.items.map((i) => ({ productId: i.productId, qty: i.qty })),
        }),
      })
      sessionStorage.setItem(PENDING_KEY, JSON.stringify({ orderNumber: current.order_number, signature: signature() }))
    }
    order.value = current
    step.value = 'payment'
    await nextTick()
    window.scrollTo({ top: 0, behavior: 'smooth' })
    await mountPaymentForm()
  } catch (e) {
    error.value = (e as Error).message
  } finally {
    if (busy.value === 'continue') busy.value = ''
  }
}

async function mountPaymentForm() {
  if (!order.value || !config.value) return
  busy.value = 'form'
  formError.value = ''
  formReady.value = false
  try {
    const payment = await api<{ clientSecret: string }>(`/api/orders/${order.value.order_number}/payment`, { method: 'POST' })
    const Hyper = await loadHyper(config.value.sdkUrl)
    hyper = Hyper(config.value.publishableKey, { customBackendUrl: config.value.apiUrl })
    elements = hyper.elements({
      clientSecret: payment.clientSecret,
      loader: 'auto',
      appearance: {
        theme: 'default',
        variables: { colorPrimary: '#7e1dfb', fontFamily: 'Inter Variable, system-ui, sans-serif', borderRadius: '8px' },
      },
    })
    const element = elements.create('payment', { layout: 'tabs' })
    element.mount('#obsidian-payment-form')
    element.on?.('ready', () => (formReady.value = true))
    setTimeout(() => (formReady.value = true), 2500) // older SDK builds don't send "ready"
  } catch (e) {
    formError.value = (e as Error).message
  } finally {
    busy.value = ''
  }
}

async function pay() {
  if (!hyper || !elements || !order.value || !config.value) return
  busy.value = 'pay'
  formError.value = ''
  try {
    // Sends the customer to Obsidian Pay; they come back to the return URL.
    const result = await hyper.confirmPayment({
      elements,
      confirmParams: { return_url: `${config.value.returnUrl}?order=${order.value.order_number}` },
    })
    if (result?.error) formError.value = result.error.message || "The payment couldn't be started."
  } catch (e) {
    formError.value = (e as Error).message
  } finally {
    busy.value = ''
  }
}

function editDetails() {
  step.value = 'details'
  hyper = null
  elements = null
  formReady.value = false
}
</script>

<template>
  <main class="container-shop pt-8">
    <h1 class="text-4xl">Checkout</h1>

    <div v-if="cart.items.length === 0" class="py-20 text-center">
      <p class="font-serif text-2xl">Your cart is empty</p>
      <Button class="mt-6" as-child><RouterLink to="/shop">Browse the shop</RouterLink></Button>
    </div>

    <div v-else class="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_400px]">
      <div class="min-w-0 space-y-6">
        <!-- 1 + 2: details -->
        <section v-if="step === 'details'" class="rounded-2xl border bg-card p-6 sm:p-8">
          <form novalidate class="space-y-8" @submit.prevent="continueToPayment">
            <fieldset class="space-y-4">
              <legend class="font-serif text-xl">Contact</legend>
              <div class="space-y-1.5">
                <Label for="email">Email</Label>
                <Input id="email" v-model="details.email" type="email" autocomplete="email" :aria-invalid="invalid('email')" />
                <p v-if="invalid('email')" class="text-xs text-destructive">Enter an email address for your receipt.</p>
              </div>
            </fieldset>

            <fieldset class="space-y-4">
              <legend class="font-serif text-xl">Delivery</legend>
              <div class="grid gap-4 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="name">Full name</Label>
                  <Input id="name" v-model="details.name" autocomplete="name" :aria-invalid="invalid('name')" />
                </div>
                <div class="space-y-1.5">
                  <Label for="phone">Phone <span class="text-muted-foreground">(optional)</span></Label>
                  <Input id="phone" v-model="details.phone" type="tel" autocomplete="tel" placeholder="+501" />
                </div>
                <div class="space-y-1.5 sm:col-span-2">
                  <Label for="line1">Street address</Label>
                  <Input id="line1" v-model="details.line1" autocomplete="address-line1" :aria-invalid="invalid('line1')" />
                </div>
                <div class="space-y-1.5 sm:col-span-2">
                  <Label for="line2">Apartment, building or landmark <span class="text-muted-foreground">(optional)</span></Label>
                  <Input id="line2" v-model="details.line2" autocomplete="address-line2" />
                </div>
                <div class="space-y-1.5">
                  <Label for="city">Town or city</Label>
                  <Input id="city" v-model="details.city" autocomplete="address-level2" :aria-invalid="invalid('city')" />
                </div>
                <div class="space-y-1.5">
                  <Label for="district">District</Label>
                  <Select v-model="details.district">
                    <SelectTrigger id="district" class="w-full" :aria-invalid="invalid('district')"><SelectValue placeholder="Choose" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem v-for="d in DISTRICTS" :key="d" :value="d">{{ d }}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <p v-if="submitted && missing.length && !invalid('email')" class="text-xs text-destructive">
                Fill in the highlighted fields to continue.
              </p>
              <p class="text-xs text-muted-foreground">We deliver anywhere in Belize, free.</p>
            </fieldset>

            <Alert v-if="error" variant="destructive">
              <AlertTriangle class="size-4" />
              <AlertTitle>We couldn't continue</AlertTitle>
              <AlertDescription>{{ error }}</AlertDescription>
            </Alert>

            <Button type="submit" size="lg" class="w-full" :disabled="busy === 'continue'">
              <Loader2 v-if="busy === 'continue'" class="size-4 animate-spin" />
              Continue to payment
            </Button>
          </form>
        </section>

        <template v-else>
          <!-- Details, done -->
          <section class="flex items-start justify-between gap-4 rounded-2xl border bg-card p-6">
            <div class="min-w-0 text-sm">
              <p class="font-medium">Delivering to {{ details.name }}</p>
              <p class="text-muted-foreground">
                {{ [details.line1, details.line2, details.city, details.district + ' District'].filter(Boolean).join(', ') }}
              </p>
              <p class="mt-1 text-muted-foreground">Receipt to {{ details.email }}</p>
            </div>
            <Button variant="ghost" size="sm" @click="editDetails"><Pencil class="size-4" /> Edit</Button>
          </section>

          <!-- 3: payment -->
          <section class="rounded-2xl border-2 border-obsidian/25 bg-card p-6 sm:p-8">
            <div class="flex items-center gap-3">
              <ObsidianMark class="size-7" />
              <div>
                <h2 class="text-xl">Pay with Obsidian</h2>
                <p class="text-sm text-muted-foreground">Order {{ order?.order_number }}</p>
              </div>
            </div>

            <div class="mt-6 rounded-xl bg-obsidian-soft/60 p-4"><HowPayingWorks compact /></div>

            <div class="relative mt-6 min-h-24">
              <div id="obsidian-payment-form" class="w-full" />
              <div v-if="busy === 'form' || (!formReady && !formError)" class="absolute inset-0 grid place-items-center bg-card">
                <span class="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 class="size-4 animate-spin" /> Loading the secure payment form
                </span>
              </div>
            </div>

            <Alert v-if="formError" variant="destructive" class="mt-4">
              <AlertTriangle class="size-4" />
              <AlertTitle>The payment form didn't load</AlertTitle>
              <AlertDescription>
                {{ formError }}
                <Button variant="outline" size="sm" class="mt-3" @click="mountPaymentForm"><RotateCcw class="size-4" /> Try again</Button>
              </AlertDescription>
            </Alert>

            <Button
              size="lg"
              class="mt-6 w-full bg-obsidian text-white hover:bg-obsidian/90"
              :disabled="!formReady || busy === 'pay' || !!formError"
              @click="pay"
            >
              <Loader2 v-if="busy === 'pay'" class="size-4 animate-spin" />
              <Lock v-else class="size-4" />
              Pay {{ money(order?.amount_cents ?? cart.subtotalCents, order?.currency) }}
            </Button>
            <p class="mt-3 text-center text-xs text-muted-foreground">
              You'll confirm on Obsidian Pay's page, then come straight back here.
            </p>
            <p v-if="config?.testMode" class="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-center text-xs text-amber-900">
              Sandbox: use any card number and name, and the code <span class="font-mono font-semibold">123456</span>.
            </p>
          </section>
        </template>
      </div>

      <aside class="rounded-2xl border bg-card p-6 lg:sticky lg:top-24">
        <h2 class="text-xl">Your order</h2>
        <div class="mt-5"><OrderSummary :lines="lines" :total-cents="cart.subtotalCents" /></div>
        <p v-if="order && order.amount_cents !== cart.subtotalCents" class="mt-4 text-xs text-muted-foreground">
          Prices are checked on our server; you'll pay {{ money(order.amount_cents, order.currency) }}.
        </p>
      </aside>
    </div>
  </main>
</template>
